import type { Metadata } from "next";
import { requireAuthenticatedUser } from "@/src/utils/supabase/require-auth";

export const metadata: Metadata = {
  title: "JACK AI",
  description: "Ask questions, explore ideas and get learning help with JACK AI.",
  alternates: { canonical: "/ai" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AiLayout({ children }: { children: React.ReactNode }) {
  await requireAuthenticatedUser("/ai");
  return children;
}
