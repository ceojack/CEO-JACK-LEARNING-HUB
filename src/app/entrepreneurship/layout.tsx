import type { Metadata } from "next";
import { requireAuthenticatedUser } from "@/src/utils/supabase/require-auth";

export const metadata: Metadata = {
  title: "Entrepreneurship Hub",
  description: "Develop business thinking, financial literacy and practical opportunities.",
  alternates: { canonical: "/entrepreneurship" },
};

export default async function EntrepreneurshipLayout({ children }: { children: React.ReactNode }) {
  await requireAuthenticatedUser("/entrepreneurship");
  return children;
}
