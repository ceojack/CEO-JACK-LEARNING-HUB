import { BlogManager } from "./blog-manager";

export const metadata = { title: "Blog | CEO JACK Learning Hub", robots: { index: false, follow: false } };

export default function AdminBlogPage() {
  return <BlogManager />;
}
