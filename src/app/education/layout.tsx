import type { Metadata } from "next";
import { requireAuthenticatedUser } from "@/src/utils/supabase/require-auth";

export const metadata: Metadata = {
  title: "Education Hub",
  description: "Explore classes, subjects, lessons and learning resources with CEO JACK LEARNING HUB.",
  alternates: { canonical: "/education" },
};

export default async function EducationLayout({ children }: { children: React.ReactNode }) {
  await requireAuthenticatedUser("/education");
  return children;
}
