import { blogPosts, type BlogPost } from "@/src/utils/blog-posts";
import { parseBlogEditorContent } from "@/src/utils/blog-content";
import { createClient } from "@/src/utils/supabase/server";
import { isSupabaseConfigured } from "@/src/utils/supabase/config";

type BlogPostRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  date_published: string;
  read_time: string;
  image: string;
  image_alt: string;
  image_credit: string;
  intro: string;
  content: string;
  status: "draft" | "published";
};

function toBlogPost(row: BlogPostRow): BlogPost {
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: row.category,
    datePublished: row.date_published,
    readTime: row.read_time,
    image: row.image || "/assets/images/banner.jpeg",
    imageAlt: row.image_alt,
    imageCredit: row.image_credit,
    intro: row.intro,
    sections: parseBlogEditorContent(row.content),
  };
}

export async function getPublishedBlogPosts(): Promise<BlogPost[]> {
  if (!isSupabaseConfigured()) return blogPosts;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("blog_posts")
      .select("id,slug,title,description,category,date_published,read_time,image,image_alt,image_credit,intro,content,status")
      .eq("status", "published")
      .order("date_published", { ascending: false });
    if (error) {
      if (/does not exist|schema cache/i.test(error.message)) return blogPosts;
      console.error("Could not load published blog articles:", error.message);
      return [];
    }
    return (data ?? []).map((row) => toBlogPost(row as BlogPostRow));
  } catch (error) {
    console.error("Could not load published blog articles:", error);
    return [];
  }
}

export async function getPublishedBlogPost(slug: string): Promise<BlogPost | undefined> {
  if (!isSupabaseConfigured()) return blogPosts.find((post) => post.slug === slug);
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("blog_posts")
      .select("id,slug,title,description,category,date_published,read_time,image,image_alt,image_credit,intro,content,status")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    if (!error) return data ? toBlogPost(data as BlogPostRow) : undefined;
    if (/does not exist|schema cache/i.test(error.message)) return blogPosts.find((post) => post.slug === slug);
    console.error("Could not load blog article:", error.message);
  } catch (error) {
    console.error("Could not load blog article:", error);
    return undefined;
  }
  return undefined;
}

