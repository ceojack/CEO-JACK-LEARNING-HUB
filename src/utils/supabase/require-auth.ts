import { redirect } from "next/navigation";
import { createClient } from "@/src/utils/supabase/server";
import { isSupabaseConfigured } from "@/src/utils/supabase/config";

/** Require a Supabase session for learning areas and retain the requested destination. */
export async function requireAuthenticatedUser(destination: string) {
  const safeDestination = destination.startsWith("/") && !destination.startsWith("//")
    ? destination
    : "/dashboard";

  if (!isSupabaseConfigured()) {
    redirect(`/auth?mode=signin&next=${encodeURIComponent(safeDestination)}`);
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) {
    redirect(`/auth?mode=signin&next=${encodeURIComponent(safeDestination)}`);
  }
}
