import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/src/utils/supabase/server";
import { isAdminEmail } from "@/src/utils/supabase/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Welcome to Your Learning Journey",
  robots: { index: false, follow: false },
};

const sectors = [
  {
    number: "01",
    name: "Education Hub",
    description: "Explore school subjects, lessons and guided learning resources.",
    mark: "E",
  },
  {
    number: "02",
    name: "Digital Skills Hub",
    description: "Build practical technology skills through hands-on learning.",
    mark: "D",
  },
  {
    number: "03",
    name: "Entrepreneurship Hub",
    description: "Develop business ideas and learn how to turn them into action.",
    mark: "B",
  },
  {
    number: "04",
    name: "JACK AI",
    description: "Get an AI learning companion for questions, ideas and projects.",
    mark: "AI",
  },
];

export default async function PostSignInPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/auth?mode=signin&next=%2Fpost-signin");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "admin" && isAdminEmail(user.email)) redirect("/admin");

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#080d1b] px-4 py-10 text-slate-100 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(99,133,255,.18),transparent_58%),radial-gradient(ellipse_at_90%_95%,rgba(155,123,255,.12),transparent_45%)]" />
      <section className="w-full max-w-3xl rounded-3xl border border-white/10 bg-slate-900/85 p-5 shadow-[0_32px_100px_rgba(0,0,0,.38)] backdrop-blur-xl sm:p-9" aria-labelledby="welcome-title">
        <div className="mb-8 flex items-center gap-3">
          <Image src="/assets/images/logo1.webp" alt="" width={48} height={48} className="size-12 rounded-xl object-cover" priority />
          <div>
            <p className="text-sm font-bold tracking-[.08em] text-white">CEO JACK</p>
            <p className="mt-1 text-[10px] font-semibold tracking-[.18em] text-slate-400">LEARNING HUB</p>
          </div>
        </div>

        <p className="text-xs font-bold tracking-[.18em] text-violet-300">WELCOME TO YOUR LEARNING JOURNEY</p>
        <h1 id="welcome-title" className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">One account. Four learning sectors.</h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
          Your account gives you access to every part of CEO JACK Learning Hub. Use the same sign-in as you explore, learn and build new skills.
        </p>

        <ul className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="Learning sectors included with your account">
          {sectors.map((sector) => (
            <li key={sector.number} className="flex min-h-28 items-start gap-4 rounded-2xl border border-white/10 bg-white/[.035] p-4 sm:p-5">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl border border-violet-300/20 bg-violet-300/10 text-xs font-bold text-violet-200">{sector.mark}</span>
              <span>
                <span className="block text-[10px] font-bold tracking-[.16em] text-slate-500">{sector.number}</span>
                <span className="mt-1 block text-sm font-semibold text-white">{sector.name}</span>
                <span className="mt-1.5 block text-xs leading-5 text-slate-400">{sector.description}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
          <p className="max-w-md text-xs leading-5 text-slate-400">You’re all set. Continue to your learner dashboard whenever you’re ready.</p>
          <Link href="/dashboard" className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-violet-600 px-7 text-sm font-bold text-white shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5 hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 sm:w-auto">
            Got it <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
