import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/src/utils/supabase/server";
import { isSupabaseConfigured } from "@/src/utils/supabase/config";
import { isAdminEmail } from "@/src/utils/supabase/admin";
import { ActiveTimeTracker } from "@/src/components/active-time";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your CEO JACK LEARNING HUB learning space.",
  alternates: { canonical: "/dashboard" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/auth?mode=signin&next=%2Fdashboard");

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const userId = claims?.sub;
  if (!claims || typeof userId !== "string") redirect("/auth?mode=signin&next=%2Fdashboard");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, email, mfa_enabled")
    .eq("id", userId)
    .maybeSingle();

  const isAdmin = isAdminEmail(claims.email) || (profile?.role === "admin" && isAdminEmail(profile.email));
  if (isAdmin) {
    if (claims.aal !== "aal2") redirect("/auth/mfa?next=%2Fadmin");
    redirect("/admin");
  }

  if (claims.aal !== "aal2" && profile?.mfa_enabled) {
    redirect("/auth/mfa?next=%2Fdashboard");
  }

  return <><ActiveTimeTracker userId={userId} />{children}</>;
}
