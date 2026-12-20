import { NextResponse } from "next/server";
import { getAuthenticatedClient } from "@/src/utils/supabase/auth";
import { isSupabaseConfigured } from "@/src/utils/supabase/config";
import { consumeRateLimit } from "@/src/utils/rate-limit";
import { readJsonBody } from "@/src/utils/read-json";

export const dynamic = "force-dynamic";

const allowedModes = new Set(["general", "education", "coding", "business"]);
const noStore = { "Cache-Control": "private, no-store" };

function response(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: noStore });
}

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) return response({ error: "Conversation storage is unavailable." }, 503);
  const auth = await getAuthenticatedClient(request);
  if (!auth) return response({ error: "Sign in to load saved conversations." }, 401);

  const { data, error } = await auth.supabase
    .from("ai_conversations")
    .select("id, title, mode, messages, updated_at")
    .eq("user_id", auth.userId)
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("Could not load saved JACK AI conversations:", error.message);
    return response({ error: "Saved conversations could not be loaded." }, 500);
  }

  return response({ conversations: (data || []).map((item) => ({
    id: item.id,
    title: item.title,
    mode: item.mode,
    messages: item.messages,
    updatedAt: new Date(item.updated_at).getTime(),
  })) });
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) return response({ error: "Conversation storage is unavailable." }, 503);
  const auth = await getAuthenticatedClient(request);
  if (!auth) return response({ error: "Sign in to save conversations." }, 401);
  const rate = consumeRateLimit(`ai-conversations:${auth.userId}`, 180, 10 * 60_000);
  if (!rate.allowed) return response({ error: "Conversation saves are temporarily limited. Try again shortly." }, 429);

  const parsed = await readJsonBody(request, 512 * 1024);
  if (parsed.error || !parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
    return response({ error: "Send a valid conversation." }, parsed.error === "too_large" ? 413 : 400);
  }

  const body = parsed.value as Record<string, unknown>;
  const id = typeof body.id === "string" ? body.id.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  const mode = typeof body.mode === "string" ? body.mode : "";
  const messages = body.messages;
  if (!id || id.length > 100 || !title || !allowedModes.has(mode) || !Array.isArray(messages) || messages.length > 200) {
    return response({ error: "Conversation details are incomplete or invalid." }, 400);
  }

  const validMessages = messages.every((message) =>
    typeof message === "object" && message !== null &&
    "role" in message && (message.role === "user" || message.role === "assistant") &&
    "content" in message && typeof message.content === "string" && message.content.length <= 20_000,
  );
  if (!validMessages || new TextEncoder().encode(JSON.stringify(messages)).byteLength > 500 * 1024) {
    return response({ error: "This conversation is too large to save." }, 413);
  }

  const { error } = await auth.supabase.from("ai_conversations").upsert({
    user_id: auth.userId,
    id,
    title,
    mode,
    messages,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id,id" });
  if (error) {
    console.error("Could not save JACK AI conversation:", error.message);
    return response({ error: "This conversation could not be saved." }, 500);
  }
  return response({ saved: true });
}

export async function DELETE(request: Request) {
  if (!isSupabaseConfigured()) return response({ error: "Conversation storage is unavailable." }, 503);
  const auth = await getAuthenticatedClient(request);
  if (!auth) return response({ error: "Sign in to delete saved conversations." }, 401);

  const id = new URL(request.url).searchParams.get("id");
  let query = auth.supabase.from("ai_conversations").delete().eq("user_id", auth.userId);
  if (id) query = query.eq("id", id);
  const { error } = await query;
  if (error) {
    console.error("Could not delete JACK AI conversations:", error.message);
    return response({ error: "Saved conversations could not be deleted." }, 500);
  }
  return response({ deleted: true });
}
