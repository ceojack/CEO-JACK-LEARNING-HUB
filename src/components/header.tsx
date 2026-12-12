"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SocialLinks } from "@/src/components/social-links";
import { ThemeControl } from "@/src/components/theme-control";
import type { Session } from "@supabase/supabase-js";
import { UserAvatar } from "@/src/components/user-avatar";
import { createClient } from "@/src/utils/supabase/client";
import { isSupabaseConfigured } from "@/src/utils/supabase/config";
import { isAdminEmail } from "@/src/utils/supabase/admin";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/#hubs", label: "Hubs" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About" },
  { href: "/services", label: "Services" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
] as const;

type SiteHeaderProps = {
  active?: (typeof navItems)[number]["href"] | "/get-started";
};

const actionLink = "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-indigo-300/40 bg-gradient-to-r from-indigo-500 to-violet-500 px-4 text-xs font-bold text-white shadow-lg shadow-indigo-950/30 transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300";

type HeaderAccount = { email: string; avatarUrl: string | null; dashboardHref: "/admin" | "/dashboard" };

export function SiteHeader({ active = "/" }: SiteHeaderProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [account, setAccount] = useState<HeaderAccount | null>(null);
  const [authReady, setAuthReady] = useState(() => !isSupabaseConfigured());
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [logoutPending, setLogoutPending] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const closeMenu = () => {
    setMenuOpen(false);
    setAccountMenuOpen(false);
  };

  async function handleLogout() {
    if (logoutPending) return;
    setLogoutPending(true);
    setLogoutError("");

    try {
      const { error } = await createClient().auth.signOut();
      if (error) throw error;
      setAccount(null);
      closeMenu();
      router.replace("/");
      router.refresh();
    } catch {
      setLogoutError("Could not log out. Please try again.");
      setLogoutPending(false);
    }
  }

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }

    let mounted = true;
    let sessionVersion = 0;

    try {
      const supabase = createClient();
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        // Defer profile fetching until after Supabase finishes its auth callback.
        window.setTimeout(() => {
          void syncAccount(session);
        }, 0);
      });

      async function syncAccount(session: Session | null) {
        const version = ++sessionVersion;
        const user = session?.user;
        if (!user) {
          if (!mounted) return;
          setAccount(null);
          setAuthReady(true);
          return;
        }

        const email = user.email ?? "";
        const metadata = user.user_metadata ?? {};
        const avatarUrl = typeof metadata.avatar_url === "string"
          ? metadata.avatar_url
          : typeof metadata.picture === "string" ? metadata.picture : null;
        const currentAccount: HeaderAccount = {
          email,
          avatarUrl,
          dashboardHref: isAdminEmail(email) ? "/admin" : "/dashboard",
        };

        if (!mounted) return;
        setAccount(currentAccount);
        setAuthReady(true);

        try {
          const response = await fetch("/api/profile", { cache: "no-store" });
          if (!response.ok) return;
          const result = await response.json() as { user?: { avatarUrl?: string | null } };
          if (!mounted || version !== sessionVersion) return;
          setAccount((current) => current?.email === email
            ? { ...current, avatarUrl: result.user?.avatarUrl || current.avatarUrl }
            : current);
        } catch {
          // The auth metadata picture and person placeholder remain available offline.
        }
      }

      return () => {
        mounted = false;
        sessionVersion += 1;
        subscription.unsubscribe();
      };
    } catch {
      window.setTimeout(() => {
        if (mounted) setAuthReady(true);
      }, 0);
    }
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!(event.target instanceof Element) || !event.target.closest("[data-account-menu]")) {
        setAccountMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setAccountMenuOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen]);

  const accountMenu = account ? (
    <div className="relative" data-account-menu>
      <button
        type="button"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-transparent transition hover:border-white/15 hover:bg-white/[.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
        aria-label="Open account menu"
        aria-haspopup="menu"
        aria-expanded={accountMenuOpen}
        onClick={() => setAccountMenuOpen((open) => !open)}
      >
        <UserAvatar src={account.avatarUrl} className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-full border border-indigo-200/40 bg-gradient-to-br from-blue-500 to-violet-500 text-white" />
      </button>
      {accountMenuOpen ? (
        <div className="absolute right-0 top-[calc(100%+8px)] z-[1100] w-52 rounded-xl border border-white/10 bg-[#10182a] p-2 shadow-2xl shadow-black/40" role="menu" aria-label="Account options">
          <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[.14em] text-slate-500">Your account</p>
          <Link href={account.dashboardHref} role="menuitem" className="flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-slate-200 transition hover:bg-white/[.06] hover:text-white" onClick={closeMenu}>Dashboard</Link>
          <div className="my-1 border-t border-white/[.08]" />
          {logoutError ? <p className="px-3 py-2 text-[11px] text-rose-300" role="alert">{logoutError}</p> : null}
          <button type="button" role="menuitem" disabled={logoutPending} onClick={() => void handleLogout()} className="flex min-h-10 w-full items-center rounded-lg px-3 text-left text-xs font-semibold text-rose-200 transition hover:bg-rose-400/10 disabled:cursor-wait disabled:opacity-60">{logoutPending ? "Logging out…" : "Log out"}</button>
        </div>
      ) : null}
    </div>
  ) : null;

  const authLoading = <span className="h-9 w-[118px] animate-pulse rounded-lg bg-white/[.07]" aria-label="Checking sign-in status" />;

  return (
    <header className="sticky top-0 z-[1000] border-b border-white/[.07] bg-[#080d1b]/95 text-[#f5f7ff] shadow-lg shadow-black/10 backdrop-blur-xl">
      <div className="mx-auto flex min-h-[76px] w-[min(1320px,calc(100%-2rem))] items-center justify-between gap-4 max-[600px]:min-h-[68px] max-[600px]:w-[calc(100%-1.25rem)]">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="CEO JACK Learning Hub home" onClick={closeMenu}>
          <Image src="/assets/images/logo1.webp" alt="" className="size-10 rounded-xl object-contain" width={40} height={40} priority />
          <span className="grid gap-1 leading-none">
            <strong className="text-[13px] font-bold tracking-[.08em]">CEO JACK</strong>
            <small className="text-[8px] font-bold tracking-[.2em] text-slate-400">LEARNING HUB</small>
          </span>
        </Link>

        <button
          className="grid size-11 shrink-0 place-content-center gap-[5px] rounded-xl border border-white/10 bg-white/[.035] min-[1200px]:hidden"
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="mobileMenu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className={`h-0.5 w-[18px] rounded bg-slate-100 transition-transform ${menuOpen ? "translate-y-[7px] rotate-45" : ""}`} />
          <span className={`h-0.5 w-[18px] rounded bg-slate-100 transition-opacity ${menuOpen ? "opacity-0" : ""}`} />
          <span className={`h-0.5 w-[18px] rounded bg-slate-100 transition-transform ${menuOpen ? "-translate-y-[7px] -rotate-45" : ""}`} />
        </button>

        <nav className="hidden items-center gap-[clamp(10px,1.25vw,18px)] min-[1200px]:flex" aria-label="Main navigation">
          {navItems.map((item) => {
            const selected = active === item.href;
            return <Link key={item.href} href={item.href} className={`relative inline-flex min-h-10 items-center text-[12px] font-medium transition-colors hover:text-white ${selected ? "text-white after:absolute after:inset-x-0 after:-bottom-[18px] after:h-0.5 after:bg-indigo-300 after:content-['']" : "text-slate-300"}`} aria-current={selected ? "page" : undefined}>{item.label}</Link>;
          })}
          {!authReady ? authLoading : account ? (
            <>
              {accountMenu}
              <Link href={account.dashboardHref} className={actionLink}>Dashboard</Link>
            </>
          ) : (
            <>
              <Link href="/auth?mode=signin" className="inline-flex min-h-10 items-center rounded-lg border border-white/20 px-3.5 text-xs font-semibold text-slate-100 transition hover:border-indigo-300/50 hover:bg-indigo-400/10">Log in</Link>
              <Link href="/get-started" className={actionLink} aria-current={active === "/get-started" ? "page" : undefined}>Get Started Free <span aria-hidden="true">→</span></Link>
            </>
          )}
          <ThemeControl />
          <SocialLinks />
        </nav>

        <nav
          className={`absolute left-3 right-3 top-[calc(100%+8px)] z-20 flex-col gap-1 rounded-2xl border border-white/10 bg-[#0b1020]/[.99] p-3 shadow-2xl shadow-black/40 min-[1200px]:hidden ${menuOpen ? "flex" : "hidden"}`}
          id="mobileMenu"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => {
            const selected = active === item.href;
            return <Link key={item.href} href={item.href} className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-medium ${selected ? "border-l-[3px] border-indigo-300 bg-indigo-400/10 text-white" : "text-slate-200 hover:bg-white/5"}`} aria-current={selected ? "page" : undefined} onClick={closeMenu}>{item.label}</Link>;
          })}
          {!authReady ? (
            <div className="h-10 w-full animate-pulse rounded-lg bg-white/[.07]" aria-label="Checking sign-in status" />
          ) : account ? (
            <>
              {accountMenu}
              <Link href={account.dashboardHref} className={`${actionLink} mt-1 w-full`} onClick={closeMenu}>Dashboard</Link>
            </>
          ) : (
            <>
              <Link href="/auth?mode=signin" className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-slate-200 hover:bg-white/5" onClick={closeMenu}>Log in</Link>
              <Link href="/get-started" className={`${actionLink} mt-1 w-full`} aria-current={active === "/get-started" ? "page" : undefined} onClick={closeMenu}>Get Started Free <span aria-hidden="true">→</span></Link>
            </>
          )}
          <div className="mt-2 border-t border-white/10 px-2 pt-3">
            <ThemeControl compact />
          </div>
          <div className="mt-2 border-t border-white/10 px-2 pt-3">
            <p className="mb-2 text-xs font-semibold text-slate-400">Follow CEO JACK</p>
            <SocialLinks />
          </div>
        </nav>
      </div>
    </header>
  );
}
