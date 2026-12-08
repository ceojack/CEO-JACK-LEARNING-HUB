import { NextResponse } from "next/server";
import { requireAdmin, protectedHeaders, recordAdminActivity } from "../_lib";
import { readJsonBody } from "@/src/utils/read-json";

export const dynamic = "force-dynamic";

type BlogInput = {
  title: string;
  slug: string;
  description: string;
  category: string;
  datePublished: string;
  image: string;
  imageAlt: string;
  imageCredit: string;
  intro: string;
  content: string;
  status: "draft" | "published";
};

function parseInput(value: unknown): BlogInput | null {
  if (!value || typeof value !== "object") return null;
  const body = value as Record<string, unknown>;
  const stringValue = (key: string, max: number) => typeof body[key] === "string" ? body[key].trim().slice(0, max) : "";
  const title = stringValue("title", 160);
  const slug = stringValue("slug", 180).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  const status = body.status === "published" ? "published" : body.status === "draft" ? "draft" : null;
  if (!title || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !status) return null;
  const intro = stringValue("intro", 2000);
  const content = stringValue("content", 50000);
  if (status === "published" && !intro && !content) return null;
  return {
    title,
    slug,
    description: stringValue("description", 320),
    category: stringValue("category", 80) || "Learning skills",
    datePublished: /^\d{4}-\d{2}-\d{2}$/.test(String(body.datePublished ?? "")) ? String(body.datePublished) : new Date().toISOString().slice(0, 10),
    image: stringValue("image", 2048) || "/assets/images/banner.jpeg",
    imageAlt: stringValue("imageAlt", 240),
    imageCredit: stringValue("imageCredit", 180),
    intro,
    content,
    status,
  };
}

function response(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: protectedHeaders });
}

export async function GET(request: Request) {
  const access = await requireAdmin(request);
  if ("response" in access) return access.response;
  const { data, error } = await access.auth.supabase
    .from("blog_posts")
    .select("id,slug,title,description,category,date_published,read_time,image,image_alt,image_credit,intro,content,status,created_at,updated_at,published_at")
    .order("updated_at", { ascending: false })
    .limit(500);
  if (error) return response({ error: /does not exist|schema cache/i.test(error.message) ? "Blog catalog is not ready. Apply the admin blog catalog migration." : "Could not load blog articles." }, 500);
  return response({ posts: data ?? [] });
}

export async function POST(request: Request) {
  const access = await requireAdmin(request);
  if ("response" in access) return access.response;
  const parsed = await readJsonBody(request, 60_000);
  const input = parsed.value ? parseInput(parsed.value) : null;
  if (parsed.error || !input) return response({ error: "Add a title and a valid article slug before saving." }, 400);
  const { data, error } = await access.auth.supabase
    .from("blog_posts")
    .insert({
      title: input.title,
      slug: input.slug,
      description: input.description,
      category: input.category,
      date_published: input.datePublished,
      image: input.image,
      image_alt: input.imageAlt,
      image_credit: input.imageCredit,
      intro: input.intro,
      content: input.content,
      status: input.status,
      read_time: `${Math.max(1, Math.ceil((input.intro + " " + input.content).trim().split(/\s+/).filter(Boolean).length / 200))} min read`,
      published_at: input.status === "published" ? new Date().toISOString() : null,
      created_by: access.auth.userId,
      updated_by: access.auth.userId,
    })
    .select("id,slug,title,status,updated_at")
    .single();
  if (error) return response({ error: error.code === "23505" ? "That article URL is already in use." : "Could not save the article." }, 400);
  await recordAdminActivity(access.auth.supabase, access.auth.userId, input.status === "published" ? "published blog article" : "created blog draft", "blog_post", data.id, { slug: data.slug });
  return response({ post: data }, 201);
}
