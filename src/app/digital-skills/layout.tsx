import type { Metadata } from "next";
import { requireAuthenticatedUser } from "@/src/utils/supabase/require-auth";

export const metadata: Metadata = {
  title: "Digital Skills Hub",
  description: "Build practical technology skills through web development, programming, AI and projects.",
  alternates: { canonical: "/digital-skills" },
};

export default async function DigitalSkillsLayout({ children }: { children: React.ReactNode }) {
  await requireAuthenticatedUser("/digital-skills");
  return children;
}
