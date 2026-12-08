import { NextResponse } from "next/server";
import { protectedHeaders, recordAdminActivity, requireAdmin } from "../../_lib";
import { readJsonBody } from "@/src/utils/read-json";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ postId: string }> }) {
  const access = await requireAdmin(request);
  if ("response" in access) return access.response;
  const { postId } = await context.params;
  const parsed = await readJsonBody(request, 60_000);
  if (parsed.error || !parsed.value || typeof parsed.value !== "object") return NextResponse.json({ error: "Send valid article details." }, { status: 400, headers: protectedHeaders });
  const body = parsed.value as Record<string, unknown>;
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 160) : "";
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") : "";
  const status = body.status === "published" ? "published" : body.status === "draft" ? "draft" : null;
  if (!title || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !status) return NextResponse.json({ error: "Add a title and a valid article slug before saving." }, { status: 400, headers: protectedHeaders });
  const value = (key: string, max: number) => typeof body[key] === "string" ? (body[key] as string).trim().slice(0, max) : "";
  const intro = value("intro", 2000);
  const content = value("content", 50000);
  if (status === "published" && !intro && !content) return NextResponse.json({ error: "Add an introduction or article content before publishing." }, { status: 400, headers: protectedHeaders });
  const { data, error } = await access.auth.supabase.from("blog_posts").update({
    title,
    slug,
    description: value("description", 320),
    category: value("category", 80) || "Learning skills",
    date_published: /^\d{4}-\d{2}-\d{2}$/.test(String(body.datePublished ?? "")) ? String(body.datePublished) : new Date().toISOString().slice(0, 10),
    image: value("image", 2048) || "/assets/images/banner.jpeg",
    image_alt: value("imageAlt", 240),
    image_credit: value("imageCredit", 180),
    intro,
    content,
    status,
    read_time: `${Math.max(1, Math.ceil((intro + " " + content).trim().split(/\s+/).filter(Boolean).length / 200))} min read`,
    published_at: status === "published" ? new Date().toISOString() : null,
    updated_by: access.auth.userId,
    updated_at: new Date().toISOString(),
  }).eq("id", postId).select("id,slug,title,status,updated_at").maybeSingle();
  if (error || !data) return NextResponse.json({ error: error?.code === "23505" ? "That article URL is already in use." : "Could not update the article." }, { status: error?.code === "23505" ? 409 : 400, headers: protectedHeaders });
  await recordAdminActivity(access.auth.supabase, access.auth.userId, status === "published" ? "published blog article" : "saved blog article draft", "blog_post", data.id, { slug: data.slug });
  return NextResponse.json({ post: data }, { headers: protectedHeaders });
}

export async function DELETE(request: Request, context: { params: Promise<{ postId: string }> }) {
  const access = await requireAdmin(request);
  if ("response" in access) return access.response;
  const { postId } = await context.params;
  const { error } = await access.auth.supabase.from("blog_posts").delete().eq("id", postId);
  if (error) return NextResponse.json({ error: "Could not delete the article." }, { status: 400, headers: protectedHeaders });
  await recordAdminActivity(access.auth.supabase, access.auth.userId, "deleted blog article", "blog_post", postId);
  return NextResponse.json({ success: true }, { headers: protectedHeaders });
}
