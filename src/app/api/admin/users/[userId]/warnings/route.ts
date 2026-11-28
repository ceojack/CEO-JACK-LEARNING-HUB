import { NextResponse } from "next/server";
import { readJsonBody } from "@/src/utils/read-json";
import { protectedHeaders, recordAdminActivity, requireAdmin } from "../../../_lib";

export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ userId: string }> };
const isUuid = (value: string) => /^[0-9a-f-]{36}$/i.test(value);

async function getLearner(request: Request, userId: string) {
  const access = await requireAdmin(request);
  if ("response" in access) return { response: access.response } as const;
  if (!isUuid(userId)) return { response: NextResponse.json({ error: "Choose a valid learner." }, { status: 400 }) } as const;
  const db = access.auth.supabase;
  const { data: learner, error } = await db.from("profiles").select("id, role").eq("id", userId).maybeSingle();
  if (error || learner?.role !== "learner") return { response: NextResponse.json({ error: "Learner not found." }, { status: 404 }) } as const;
  return { access, db } as const;
}

export async function POST(request: Request, { params }: RouteContext) {
  const { userId } = await params;
  const context = await getLearner(request, userId);
  if ("response" in context) return context.response;
  const parsed = await readJsonBody(request, 4096);
  const value = parsed.value as { title?: unknown; message?: unknown; severity?: unknown } | undefined;
  const title = typeof value?.title === "string" ? value.title.trim() : "";
  const message = typeof value?.message === "string" ? value.message.trim() : "";
  const severity = value?.severity;
  if (parsed.error || title.length < 3 || title.length > 120 || message.length < 3 || message.length > 2000 || !["notice", "warning", "urgent"].includes(String(severity))) {
    return NextResponse.json({ error: "Enter a title, message, and valid severity." }, { status: 400 });
  }
  const { data, error } = await context.db.from("learner_warnings").insert({
    learner_id: userId, issued_by: context.access.auth.userId, title, message, severity,
  }).select("id, title, message, severity, status, created_at, resolved_at").single();
  if (error) return NextResponse.json({ error: "The learner warning could not be saved." }, { status: 502 });
  await recordAdminActivity(context.access.auth.supabase, context.access.auth.userId, "learner.warning_issued", "learner", userId, { severity: String(severity) });
  return NextResponse.json({ warning: data, message: "Warning added to the learner dashboard." }, { headers: protectedHeaders });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { userId } = await params;
  const context = await getLearner(request, userId);
  if ("response" in context) return context.response;
  const parsed = await readJsonBody(request, 1024);
  const warningId = (parsed.value as { warningId?: unknown } | undefined)?.warningId;
  if (parsed.error || typeof warningId !== "string" || !isUuid(warningId)) return NextResponse.json({ error: "Choose a valid warning." }, { status: 400 });
  const { data, error } = await context.db.from("learner_warnings").update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: context.access.auth.userId })
    .eq("id", warningId).eq("learner_id", userId).eq("status", "active")
    .select("id").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "The warning could not be resolved." }, { status: 409 });
  await recordAdminActivity(context.access.auth.supabase, context.access.auth.userId, "learner.warning_resolved", "learner", userId, { warning_id: warningId });
  return NextResponse.json({ success: true, message: "Warning marked resolved." }, { headers: protectedHeaders });
}
