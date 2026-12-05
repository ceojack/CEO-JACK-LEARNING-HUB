import { NextResponse } from "next/server";
import { protectedHeaders, requireAdmin } from "../_lib";

export const dynamic = "force-dynamic";

type Range = "week" | "month" | "year";
type SignupRow = { created_at: string | null };
type ActivityRow = { user_id: string; activity_date: string; last_active_at: string; active_seconds: number };

const PAGE_SIZE = 1000;
const MAX_ROWS = 100_000;

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, amount: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + amount);
  return result;
}

export async function GET(request: Request) {
  const access = await requireAdmin(request);
  if ("response" in access) return access.response;

  const requestedRange = new URL(request.url).searchParams.get("range");
  const range: Range = requestedRange === "month" || requestedRange === "year" ? requestedRange : "week";
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayKey = dateKey(today);
  let start: Date;
  let bucketCount: number;

  if (range === "week") {
    start = addDays(today, -today.getUTCDay());
    bucketCount = 7;
  } else if (range === "month") {
    start = addDays(today, -29);
    bucketCount = 30;
  } else {
    start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 1));
    bucketCount = 12;
  }

  const startKey = dateKey(start);
  const db = access.auth.supabase;
  const [totalUsersResult, learnersResult] = await Promise.all([
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "learner"),
  ]);
  if (totalUsersResult.error || learnersResult.error) {
    return NextResponse.json({ error: "User analytics could not be loaded." }, { status: 502, headers: protectedHeaders });
  }

  const signups: SignupRow[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await db
      .from("profiles")
      .select("created_at")
      .gte("created_at", start.toISOString())
      .lte("created_at", now.toISOString())
      .order("created_at", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) return NextResponse.json({ error: "Signup analytics could not be loaded." }, { status: 502, headers: protectedHeaders });
    const page = data ?? [];
    signups.push(...page);
    if (page.length < PAGE_SIZE) break;
    if (signups.length >= MAX_ROWS) return NextResponse.json({ error: "This analytics range contains too many records to display." }, { status: 413, headers: protectedHeaders });
  }

  const activity: ActivityRow[] = [];
  let activityAvailable = true;
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await db
      .from("activity_daily")
      .select("user_id,activity_date,last_active_at,active_seconds")
      .gte("activity_date", startKey)
      .lte("activity_date", todayKey)
      .order("activity_date", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) {
      activityAvailable = false;
      break;
    }
    const page = data ?? [];
    activity.push(...page);
    if (page.length < PAGE_SIZE) break;
    if (activity.length >= MAX_ROWS) return NextResponse.json({ error: "This analytics range contains too many activity records to display." }, { status: 413, headers: protectedHeaders });
  }

  const signupByBucket = new Map<string, number>();
  for (const user of signups) {
    if (!user.created_at) continue;
    const key = range === "year" ? user.created_at.slice(0, 7) : user.created_at.slice(0, 10);
    signupByBucket.set(key, (signupByBucket.get(key) ?? 0) + 1);
  }

  const activeByBucket = new Map<string, Set<string>>();
  for (const row of activity) {
    const key = range === "year" ? row.activity_date.slice(0, 7) : row.activity_date;
    const users = activeByBucket.get(key) ?? new Set<string>();
    users.add(row.user_id);
    activeByBucket.set(key, users);
  }

  const points = Array.from({ length: bucketCount }, (_, index) => {
    const bucketDate = range === "year"
      ? new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1))
      : addDays(start, index);
    const key = range === "year" ? dateKey(bucketDate).slice(0, 7) : dateKey(bucketDate);
    const label = range === "year"
      ? bucketDate.toLocaleDateString("en", { month: "short", timeZone: "UTC" })
      : range === "week"
        ? bucketDate.toLocaleDateString("en", { weekday: "short", timeZone: "UTC" })
        : bucketDate.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });
    return { key, label, signups: signupByBucket.get(key) ?? 0, activeUsers: activeByBucket.get(key)?.size ?? 0 };
  });

  const activeUserIds = new Set(activity.map((row) => row.user_id));
  const nowMs = now.getTime();
  const activeNowIds = new Set(activity
    .filter((row) => row.activity_date === todayKey)
    .filter((row) => {
      const lastActive = new Date(row.last_active_at).getTime();
      return Number.isFinite(lastActive) && lastActive <= nowMs && nowMs - lastActive <= 120_000;
    })
    .map((row) => row.user_id));

  return NextResponse.json({
    range,
    weekStartsOn: "Sunday",
    timezone: "UTC",
    points,
    totals: {
      users: totalUsersResult.count ?? 0,
      learners: learnersResult.count ?? 0,
      newUsers: signups.length,
      activeUsers: activityAvailable ? activeUserIds.size : null,
      activeNow: activityAvailable ? activeNowIds.size : null,
      activeSeconds: activityAvailable ? activity.reduce((total, row) => total + row.active_seconds, 0) : null,
    },
    activityAvailable,
  }, { headers: protectedHeaders });
}
