"use client";

import { useEffect, useRef, useState } from "react";

type ThemePreference = "dark" | "light" | "system";
const STORAGE_KEY = "ceojack-theme";
const THEME_EVENT = "ceojack-theme-change";

function readPreference(): ThemePreference {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "system" ? value : "dark";
  } catch {
    return "dark";
  }
}

function applyTheme(preference: ThemePreference) {
  const systemPrefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  document.documentElement.dataset.themePreference = preference;
  document.documentElement.dataset.theme = preference === "system"
    ? systemPrefersLight ? "light" : "dark"
    : preference;
}

export function ThemeControl({ compact = false }: { compact?: boolean }) {
  const [preference, setPreference] = useState<ThemePreference>("dark");
  const [open, setOpen] = useState(false);
  const controlRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      const saved = readPreference();
      setPreference(saved);
      applyTheme(saved);
    };
    sync();
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !controlRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (preference !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const update = () => applyTheme("system");
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [preference]);

  function chooseTheme(next: ThemePreference) {
    setPreference(next);
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Keep the choice for this page even when browser storage is unavailable.
    }
    applyTheme(next);
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  const options: { value: ThemePreference; label: string }[] = [
    { value: "dark", label: "Dark" },
    { value: "light", label: "Light" },
    { value: "system", label: "System" },
  ];

  return (
    <div className={`relative ${compact ? "w-full" : "shrink-0"}`} ref={controlRef}>
      <button
        type="button"
        className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[.04] px-3 text-[11px] font-semibold text-slate-200 transition hover:border-indigo-300/40 hover:bg-white/[.08] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${compact ? "w-full justify-between" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="inline-flex items-center gap-2">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3.5" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
          </svg>
          Theme
        </span>
        <span className="text-slate-400">{preference === "system" ? "System" : preference === "light" ? "Light" : "Dark"}</span>
      </button>
      {open ? (
        <div className={`absolute z-[1200] mt-2 w-40 rounded-xl border border-white/10 bg-[#10182a] p-1.5 shadow-2xl shadow-black/40 ${compact ? "left-0 top-full" : "right-0 top-full"}`} role="menu" aria-label="Choose color theme">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={preference === option.value}
              onClick={() => chooseTheme(option.value)}
              className={`flex min-h-9 w-full items-center justify-between rounded-lg px-3 text-left text-xs font-semibold transition hover:bg-white/[.07] ${preference === option.value ? "text-violet-200" : "text-slate-200"}`}
            >
              {option.label}
              {preference === option.value ? <span aria-hidden="true">✓</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
