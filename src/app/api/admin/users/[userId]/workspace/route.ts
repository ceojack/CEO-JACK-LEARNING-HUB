import { NextResponse } from "next/server";
import { protectedHeaders, recordAdminActivity, requireAdmin } from "../../../_lib";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ userId: string }> };
const isUuid = (value: string) => /^[0-9a-f-]{36}$/i.test(value);

export async function GET(request: Request, { params }: RouteContext) {
  const access = await requireAdmin(request);
  if ("response" in access) return access.response;
  const { userId } = await params;
  if (!isUuid(userId)) return NextResponse.json({ error: "Choose a valid learner." }, { status: 400 });

  {
    const db = access.auth.supabase;
    const { data: profile, error: profileError } = await db.from("profiles")
      .select("id, full_name, display_name, email, role, created_at, level, learning_level, age_group, interests, goals, hobby")
      .eq("id", userId).maybeSingle();
    if (profileError) return NextResponse.json({ error: "Learner profile could not be loaded." }, { status: 502 });
    if (!profile || profile.role !== "learner") return NextResponse.json({ error: "Learner not found." }, { status: 404 });

    const since = new Date();
    since.setUTCDate(since.getUTCDate() - 30);
    const [enrollments, progress, activity, card, warnings] = await Promise.all([
      db.from("enrollments").select("id, enrolled_at, courses(title, category, status)").eq("user_id", userId).order("enrolled_at", { ascending: false }),
      db.from("lesson_progress").select("lesson_id, status, completed_at").eq("user_id", userId).order("completed_at", { ascending: false }),
      db.from("activity_daily").select("active_seconds, activity_date").eq("user_id", userId).gte("activity_date", since.toISOString().slice(0, 10)),
      db.from("verified_member_cards").select("user_id, full_name, member_id, is_verified, created_at, updated_at").eq("user_id", userId).maybeSingle(),
      db.from("learner_warnings").select("id, title, message, severity, status, created_at, resolved_at").eq("learner_id", userId).order("created_at", { ascending: false }).limit(50),
    ]);
    if (enrollments.error || progress.error || activity.error || card.error || warnings.error) {
      return NextResponse.json({ error: "Some learner dashboard data could not be loaded." }, { status: 502 });
    }
    const completedLessons = (progress.data ?? []).filter((item) => item.status === "completed").length;
    const activeSeconds30Days = (activity.data ?? []).reduce((sum, item) => sum + (item.active_seconds ?? 0), 0);
    return NextResponse.json({
      profile,
      enrollments: (enrollments.data ?? []).map((item) => ({ id: item.id, enrolled_at: item.enrolled_at, course: item.courses })),
      progress: progress.data ?? [],
      completedLessons,
      activeSeconds30Days,
      verifiedCard: card.data ?? null,
      warnings: warnings.data ?? [],
    }, { headers: protectedHeaders });
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const access = await requireAdmin(request);
  if ("response" in access) return access.response;
  const { userId } = await params;
  if (!isUuid(userId)) return NextResponse.json({ error: "Choose a valid learner." }, { status: 400 });
  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: "Send valid JSON." }, { status: 400 }); }
  const verified = (payload as { verified?: unknown } | null)?.verified;
  if (typeof verified !== "boolean") return NextResponse.json({ error: "Choose a valid verification status." }, { status: 400 });

  {
    const db = access.auth.supabase;
    const { data: target } = await db.from("profiles").select("id, role").eq("id", userId).maybeSingle();
    if (!target || target.role !== "learner") return NextResponse.json({ error: "Learner not found." }, { status: 404 });
    const { data: card } = await db.from("verified_member_cards").select("user_id").eq("user_id", userId).maybeSingle();
    if (!card) return NextResponse.json({ error: "This learner has not created a verified member card yet." }, { status: 409 });
    const { error } = await db.from("verified_member_cards").update({ is_verified: verified }).eq("user_id", userId);
    if (error) return NextResponse.json({ error: "Verification status could not be changed." }, { status: 502 });
    await recordAdminActivity(access.auth.supabase, access.auth.userId, verified ? "learner.card_verified" : "learner.card_unverified", "learner", userId);
    return NextResponse.json({ success: true, message: verified ? "Verified tick added." : "Verified tick removed." });
  }
}
