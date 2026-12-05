"use client";

import { useEffect, useState } from "react";
import { formatWorldDate } from "@/src/utils/world-time";

type Warning = { id: string; title: string; message: string; severity: "notice" | "warning" | "urgent"; created_at: string };

export function LearnerWarnings() {
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/learner/warnings", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("Could not load notices");
      const result = await response.json() as { warnings?: Warning[] };
      if (!cancelled) setWarnings(result.warnings ?? []);
    }).catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [attempt]);

  if (error) return <div className="mt-4 rounded-xl border border-amber-200/15 bg-amber-200/5 p-4 text-sm text-amber-100" role="status">Learner notices couldn’t load. <button className="ml-2 underline underline-offset-2" onClick={() => { setError(false); setAttempt((count) => count + 1); }}>Retry</button></div>;
  if (!warnings.length) return null;

  return <section className="mt-4 grid gap-3" aria-label="Notices from the learning team">
    {warnings.map((warning) => <article key={warning.id} className={`rounded-xl border p-4 ${warning.severity === "urgent" ? "border-red-300/25 bg-red-300/10" : warning.severity === "warning" ? "border-amber-300/20 bg-amber-300/5" : "border-sky-300/20 bg-sky-300/5"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{warning.title}</h2><span className="text-xs font-bold uppercase tracking-wide text-slate-300">{warning.severity}</span></div>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">{warning.message}</p>
      <p className="mt-2 text-xs text-slate-400">Learning team · {formatWorldDate(warning.created_at)} UTC</p>
    </article>)}
  </section>;
}
