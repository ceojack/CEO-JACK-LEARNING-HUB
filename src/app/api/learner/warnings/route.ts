import { NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/src/utils/supabase/auth";
import { isSupabaseConfigured } from "@/src/utils/supabase/config";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) return NextResponse.json({ warnings: [] }, { headers: { "Cache-Control": "private, no-store" } });
  const auth = await getAuthenticatedClient(request);
  if (!auth) return NextResponse.json({ error: "Sign in to view learner notices." }, { status: 401 });
  const { data, error } = await auth.supabase.from("learner_warnings")
    .select("id, title, message, severity, created_at")
    .eq("learner_id", auth.userId).eq("status", "active").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Learner notices could not be loaded." }, { status: 502 });
  return NextResponse.json({ warnings: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}
