"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SiteFooter } from "@/src/components/footer";
import { getClassLabel, getSubjectLearningPlan, primarySubjects, secondarySubjects } from "@/src/utils/education-data";

type ActivityProgress = { classId: string; subjectId: string; activityId: string; completedAt: string };
const subjectKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function SubjectContent() {
  const params = useSearchParams();
  const rawClass = params.get("class") || "P1";
  const className = /^[PS][1-6]$/.test(rawClass) || rawClass === "P7" || ["baby-class", "middle-class", "top-class"].includes(rawClass) ? rawClass : "P1";
  const level = params.get("level") === "secondary" || className.startsWith("S") ? "secondary" : "primary";
  const subjects = level === "secondary" ? secondarySubjects : primarySubjects;
  const requestedName = params.get("name") || "Mathematics";
  const subject = subjects.find((item) => item.name.toLowerCase() === requestedName.toLowerCase()) ?? subjects[0];
  const plan = useMemo(() => getSubjectLearningPlan(subject.name, className), [subject.name, className]);
  const [progress, setProgress] = useState<ActivityProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const currentSubjectKey = subjectKey(subject.name);
  const completed = new Set(progress.filter((item) => item.classId === className && item.subjectId === currentSubjectKey).map((item) => item.activityId));

  const loadProgress = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/education/progress", { cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 401 ? "Sign in to save and view your learning progress." : "Failed to load your progress. Tap to retry.");
      const body = await response.json() as { progress?: ActivityProgress[] };
      setProgress(Array.isArray(body.progress) ? body.progress : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Failed to load your progress. Tap to retry.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadProgress(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadProgress]);

  async function toggleComplete(activityId: string) {
    setSaving(activityId);
    setError("");
    try {
      const isComplete = completed.has(activityId);
      const response = await fetch("/api/education/progress", {
        method: isComplete ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId: className, subjectId: currentSubjectKey, activityId }),
      });
      const body = await response.json() as { error?: string; completedAt?: string };
      if (!response.ok) throw new Error(body.error || "Your progress could not be saved. Please try again.");
      if (isComplete) setProgress((items) => items.filter((item) => !(item.classId === className && item.subjectId === currentSubjectKey && item.activityId === activityId)));
      else setProgress((items) => [...items.filter((item) => !(item.classId === className && item.subjectId === currentSubjectKey && item.activityId === activityId)), { classId: className, subjectId: currentSubjectKey, activityId, completedAt: body.completedAt || new Date().toISOString() }]);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Your progress could not be saved. Please try again.");
    } finally {
      setSaving(null);
    }
  }

  const isSpecialLesson = subject.name === "Mathematics" && className === "P7";
  const completionPercent = Math.round((completed.size / plan.length) * 100);

  return (
    <div className="min-h-screen bg-[#080e1e] text-slate-100">
      {menuOpen && <button className="fixed inset-0 z-40 bg-slate-950/70 md:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu" />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-white/10 bg-[#0b1224] p-5 transition-transform md:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <Link href="/" className="flex items-center gap-3 rounded-xl p-2 text-white" onClick={() => setMenuOpen(false)}>
          <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 font-bold">CJ</span>
          <span><strong className="block text-sm">CEO JACK</strong><small className="tracking-[.16em] text-slate-400">LEARNING HUB</small></span>
        </Link>
        <p className="mb-2 mt-10 px-3 text-[10px] font-bold tracking-[.18em] text-slate-500">LEARNING SPACE</p>
        <nav className="grid gap-1 text-sm">
          <Link className="rounded-lg px-3 py-3 text-slate-300 hover:bg-white/5" href="/dashboard">⌂　 Dashboard</Link>
          <Link className="rounded-lg bg-violet-400/10 px-3 py-3 font-semibold text-violet-200" href={`/education?level=${level}&class=${className}`}>▤　 Education Hub</Link>
          <Link className="rounded-lg px-3 py-3 text-slate-300 hover:bg-white/5" href="/digital-skills">⌘　 Digital Skills</Link>
          <Link className="rounded-lg px-3 py-3 text-slate-300 hover:bg-white/5" href="/entrepreneurship">◈　 Entrepreneurship</Link>
          <Link className="rounded-lg px-3 py-3 text-slate-300 hover:bg-white/5" href="/ai">✦　 CEO JACK AI</Link>
        </nav>
        <div className="mt-auto rounded-xl border border-white/10 bg-white/[.03] p-4 text-sm">
          <p className="font-semibold">Need a hand?</p><p className="mt-1 text-xs leading-5 text-slate-400">Ask your learning companion to explain this topic step by step.</p>
          <Link className="mt-3 inline-block font-semibold text-violet-300" href="/ai">Open CEO JACK AI →</Link>
        </div>
      </aside>
      <div className="min-h-screen md:pl-[270px]">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-white/10 bg-[#080e1e]/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" className="rounded-lg p-2 text-xl md:hidden" aria-label="Open menu" onClick={() => setMenuOpen(true)}>☰</button>
            <span className="hidden text-xs text-slate-500 sm:block">Learning Space /</span><span className="truncate text-sm font-semibold">{subject.name}</span>
          </div>
          <Link href="/education" className="shrink-0 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5">Back to subjects</Link>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-7 sm:py-9">
          <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#192847] via-[#18243f] to-[#282052] p-6 shadow-2xl shadow-black/20 sm:p-9">
            <div className="absolute -right-10 -top-20 size-64 rounded-full bg-violet-500/10 blur-3xl" aria-hidden="true" />
            <div className="relative max-w-2xl">
              <span className="inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-violet-200">{getClassLabel(className)} · SUBJECT PATHWAY</span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{subject.name}</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">{subject.description} Work through a short lesson, guided practice, and a real-world activity at your own pace.</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href={`/ai?mode=education&prompt=${encodeURIComponent(plan[0].prompt)}`} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 hover:bg-violet-100">Start learning with AI <span className="ml-2">→</span></Link>
                {isSpecialLesson && <Link href="/lesson" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-white hover:bg-white/10">Open P7 Fractions lesson</Link>}
              </div>
            </div>
          </section>

          <section className="mt-6 rounded-2xl border border-white/10 bg-[#111a2d] p-5 sm:p-6" aria-label="Subject progress">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-xs font-bold uppercase tracking-[.14em] text-violet-300">Your progress</p><p className="mt-1 text-sm text-slate-300">{completed.size} of {plan.length} pathway steps complete</p></div>
              <span className="text-xl font-bold">{completionPercent}%</span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-violet-400 transition-all" style={{ width: `${completionPercent}%` }} /></div>
            {loading && <p className="mt-3 text-xs text-slate-400" role="status">Loading your progress…</p>}
            {error && <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-rose-300"><span role="alert">{error}</span><button type="button" onClick={() => void loadProgress()} className="font-bold underline underline-offset-2">Tap to retry</button></div>}
          </section>

          <section className="mt-9" aria-labelledby="pathway-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[11px] font-bold uppercase tracking-[.18em] text-violet-300">A simple learning path</p><h2 id="pathway-heading" className="mt-2 text-2xl font-bold">Learn · Practise · Apply</h2></div><p className="text-xs text-slate-400">Take a break whenever you need one.</p></div>
            <div className="grid gap-4 lg:grid-cols-3">
              {plan.map((step, index) => {
                const isDone = completed.has(step.id);
                const href = isSpecialLesson && step.id === "practice" ? "/lesson" : `/ai?mode=education&prompt=${encodeURIComponent(step.prompt)}`;
                return <article key={step.id} className="flex min-w-0 flex-col rounded-2xl border border-white/10 bg-[#111a2d] p-5 shadow-lg shadow-black/10 sm:p-6">
                  <div className="flex items-center justify-between gap-3"><span className="grid size-10 place-items-center rounded-xl bg-violet-400/10 font-bold text-violet-200">0{index + 1}</span><span className="rounded-full bg-white/5 px-3 py-1 text-[11px] text-slate-400">{step.minutes} min</span></div>
                  <h3 className="mt-5 text-lg font-bold">{step.title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{step.focus.charAt(0).toUpperCase() + step.focus.slice(1)} — in a way that makes sense for {getClassLabel(className)}.</p>
                  <div className="mt-5 flex flex-wrap gap-2 text-[11px] text-slate-400"><span className="rounded-md border border-white/10 px-2 py-1">Short, guided steps</span><span className="rounded-md border border-white/10 px-2 py-1">Learn at your pace</span></div>
                  <div className="mt-auto grid gap-2 pt-6">
                    <Link href={href} className="flex min-h-11 items-center justify-center rounded-xl bg-violet-500 px-4 py-3 text-sm font-bold text-white hover:bg-violet-400">{isSpecialLesson && step.id === "practice" ? "Start fractions lesson" : `Start ${step.id}`} →</Link>
                    <button type="button" disabled={saving === step.id || loading} onClick={() => void toggleComplete(step.id)} className={`min-h-10 rounded-xl border px-4 py-2 text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60 ${isDone ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-white/10 text-slate-300 hover:bg-white/5"}`}>
                      {saving === step.id ? "Saving…" : isDone ? "✓ Completed · Mark incomplete" : "Mark as complete"}
                    </button>
                  </div>
                </article>;
              })}
            </div>
          </section>
          <p className="mt-8 rounded-xl border border-white/10 bg-white/[.025] p-4 text-xs leading-5 text-slate-400">Learning activities are guided practice. If an explanation feels too easy or too difficult, ask CEO JACK AI to adjust it to your level.</p>
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}

export default function SubjectPage() {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#080e1e] text-slate-300">Loading your subject…</main>}><SubjectContent /></Suspense>;
}
