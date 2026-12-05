"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { formatWorldDate, formatWorldDateTime } from "@/src/utils/world-time";

type Warning = { id: string; title: string; message: string; severity: "notice" | "warning" | "urgent"; status: "active" | "resolved"; created_at: string; resolved_at: string | null };
type Workspace = {
  profile: { id: string; full_name: string | null; display_name: string | null; email: string | null; role: string; created_at: string; level: string | null; learning_level: string | null; age_group: string | null; interests: string[] | null; goals: string[] | null; hobby: string | null };
  enrollments: { id: string; enrolled_at: string; course: { title?: string; category?: string | null; status?: string } | null }[];
  completedLessons: number;
  activeSeconds30Days: number;
  verifiedCard: { member_id: string; full_name: string; is_verified: boolean; created_at: string } | null;
  warnings: Warning[];
};

const field = "min-h-11 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400";
const button = "inline-flex min-h-10 items-center justify-center rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-wait disabled:opacity-50";
const panel = "rounded-2xl border border-white/10 bg-[#10182a] p-5 sm:p-6";

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

export function LearnerWorkspaceClient({ userId }: { userId: string }) {
  const [data, setData] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<Warning["severity"]>("warning");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/users/${userId}/workspace`, { cache: "no-store" });
      const result = await response.json() as Workspace & { error?: string };
      if (!response.ok) throw new Error(result.error || "Learner dashboard could not be loaded.");
      setData(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Learner dashboard could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function saveWarning(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/users/${userId}/warnings`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, message, severity }),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error || "Warning could not be saved.");
      setTitle(""); setMessage(""); setSeverity("warning"); setNotice(result.message || "Warning added.");
      await load();
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : "Warning could not be saved.");
    } finally { setBusy(false); }
  }

  async function resolveWarning(warningId: string) {
    setBusy(true); setNotice("");
    try {
      const response = await fetch(`/api/admin/users/${userId}/warnings`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ warningId }) });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error || "Warning could not be resolved.");
      setNotice(result.message || "Warning resolved."); await load();
    } catch (caught) { setNotice(caught instanceof Error ? caught.message : "Warning could not be resolved."); }
    finally { setBusy(false); }
  }

  async function setVerified(verified: boolean) {
    setBusy(true); setNotice("");
    try {
      const response = await fetch(`/api/admin/users/${userId}/workspace`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ verified }) });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) throw new Error(result.error || "Verification status could not be changed.");
      setNotice(result.message || "Verification updated."); await load();
    } catch (caught) { setNotice(caught instanceof Error ? caught.message : "Verification status could not be changed."); }
    finally { setBusy(false); }
  }

  if (loading && !data) return <section className="animate-pulse rounded-2xl border border-white/10 bg-[#10182a] p-8 text-sm text-slate-300" role="status">Loading learner dashboard…</section>;
  if (error && !data) return <section className="space-y-4 rounded-2xl border border-red-300/20 bg-[#10182a] p-6 text-red-100"><p role="alert">{error}</p><button className={button} onClick={() => void load()}>Retry</button><Link href="/admin/users" className="ml-3 text-sm text-slate-300">Back to users</Link></section>;
  if (!data) return null;
  const learner = data.profile;
  const name = learner.full_name || learner.display_name || "Learner";
  const activeWarnings = data.warnings.filter((warning) => warning.status === "active");

  return <section className="space-y-5 text-white">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><Link href="/admin/users" className="text-sm font-medium text-indigo-300 hover:text-indigo-200">← All users</Link><p className="mt-4 text-sm text-indigo-300">Learner workspace</p><h1 className="mt-1 break-words text-3xl font-bold">{name}</h1><p className="mt-1 break-all text-sm text-slate-400">{learner.email}</p></div>
      <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">Learner account</span>
    </header>
    {notice ? <p role="status" className="rounded-xl border border-indigo-300/20 bg-indigo-300/10 p-3 text-sm text-indigo-100">{notice}</p> : null}
    {error ? <p role="alert" className="rounded-xl border border-red-300/20 bg-red-300/5 p-3 text-sm text-red-100">{error}</p> : null}

    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <article className={panel}><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Enrolled courses</p><strong className="mt-2 block text-2xl">{data.enrollments.length}</strong></article>
      <article className={panel}><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Lessons completed</p><strong className="mt-2 block text-2xl">{data.completedLessons}</strong></article>
      <article className={panel}><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active time · 30 days</p><strong className="mt-2 block text-2xl">{formatDuration(data.activeSeconds30Days)}</strong></article>
      <article className={panel}><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active warnings</p><strong className="mt-2 block text-2xl">{activeWarnings.length}</strong></article>
    </div>

    <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
      <section className={panel} aria-labelledby="learner-details-title">
        <h2 id="learner-details-title" className="text-lg font-semibold">Learning profile</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {[["Learning level", learner.learning_level || learner.level || "Not set"], ["Age group", learner.age_group || "Not set"], ["Hobby", learner.hobby || "Not set"], ["Joined (UTC)", formatWorldDate(learner.created_at)]].map(([label, value]) => <div key={label} className="min-w-0 rounded-xl border border-white/5 bg-white/[.025] p-3"><dt className="text-xs text-slate-400">{label}</dt><dd className="mt-1 break-words text-sm font-medium">{value}</dd></div>)}
        </dl>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/5 bg-white/[.025] p-3"><h3 className="text-xs text-slate-400">Interests</h3><p className="mt-1 break-words text-sm">{learner.interests?.join(", ") || "Not set"}</p></div>
          <div className="rounded-xl border border-white/5 bg-white/[.025] p-3"><h3 className="text-xs text-slate-400">Learning goals</h3><p className="mt-1 break-words text-sm">{learner.goals?.join(", ") || "Not set"}</p></div>
        </div>
      </section>

      <section className={panel} aria-labelledby="verified-member-title">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 id="verified-member-title" className="text-lg font-semibold">Verified member tick</h2><p className="mt-1 text-sm text-slate-400">Manage the public tick on the learner’s member card.</p></div>{data.verifiedCard ? <span className={data.verifiedCard.is_verified ? "rounded-full bg-emerald-300/10 px-3 py-1 text-xs font-semibold text-emerald-200" : "rounded-full bg-slate-300/10 px-3 py-1 text-xs font-semibold text-slate-300"}>{data.verifiedCard.is_verified ? "✓ Verified" : "Not verified"}</span> : null}</div>
        {data.verifiedCard ? <><p className="mt-4 text-sm text-slate-300">{data.verifiedCard.full_name} · Card {data.verifiedCard.member_id}</p><button className={`${button} mt-4 ${data.verifiedCard.is_verified ? "border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10" : ""}`} disabled={busy} onClick={() => void setVerified(!data.verifiedCard!.is_verified)}>{data.verifiedCard.is_verified ? "Remove verified tick" : "Add verified tick"}</button></> : <p className="mt-4 rounded-xl border border-amber-200/10 bg-amber-200/5 p-3 text-sm text-amber-100">This learner has not created a verified member card yet. The tick becomes available after a card is submitted.</p>}
      </section>
    </div>

    <section className={panel} aria-labelledby="courses-title">
      <div className="flex items-end justify-between gap-3"><div><h2 id="courses-title" className="text-lg font-semibold">Course enrollments</h2><p className="mt-1 text-sm text-slate-400">Courses visible in the learner’s dashboard.</p></div><span className="text-xs text-slate-400">{data.enrollments.length} total</span></div>
      {data.enrollments.length ? <div className="mt-4 divide-y divide-white/5">{data.enrollments.map((enrollment) => <article key={enrollment.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><h3 className="font-medium">{enrollment.course?.title || "Course"}</h3><p className="text-xs text-slate-400">{enrollment.course?.category || "Uncategorised"} · Enrolled {formatWorldDate(enrollment.enrolled_at)} UTC</p></div><span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-slate-300">{enrollment.course?.status || "Available"}</span></article>)}</div> : <p className="mt-4 rounded-xl border border-dashed border-white/10 p-5 text-sm text-slate-400">No course enrollments yet.</p>}
    </section>

    <section className={panel} aria-labelledby="warnings-title">
      <div><h2 id="warnings-title" className="text-lg font-semibold">Learner notices and warnings</h2><p className="mt-1 text-sm text-slate-400">Active notices appear on the learner’s dashboard. Keep messages respectful and specific.</p></div>
      <form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={(event) => void saveWarning(event)}>
        <label className="text-sm font-medium">Title<input className={`${field} mt-1`} value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={120} required placeholder="e.g. Attendance follow-up" /></label>
        <label className="text-sm font-medium">Priority<select className={`${field} mt-1`} value={severity} onChange={(event) => setSeverity(event.target.value as Warning["severity"])}><option value="notice">Notice</option><option value="warning">Warning</option><option value="urgent">Urgent</option></select></label>
        <label className="text-sm font-medium md:col-span-2">Message<textarea className={`${field} mt-1 min-h-24 resize-y`} value={message} onChange={(event) => setMessage(event.target.value)} minLength={3} maxLength={2000} required placeholder="Explain the concern and the next step for the learner." /></label>
        <div className="md:col-span-2"><button className={button} type="submit" disabled={busy}>{busy ? "Saving…" : "Add notice to learner dashboard"}</button></div>
      </form>
      <div className="mt-5 space-y-3">
        {data.warnings.map((warning) => <article key={warning.id} className="rounded-xl border border-white/8 bg-white/[.025] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${warning.severity === "urgent" ? "bg-red-300/10 text-red-200" : warning.severity === "warning" ? "bg-amber-300/10 text-amber-100" : "bg-sky-300/10 text-sky-100"}`}>{warning.severity}</span><span className="text-xs text-slate-500">{warning.status === "active" ? "Active" : "Resolved"} · {formatWorldDateTime(warning.created_at)}</span></div>{warning.status === "active" ? <button type="button" className="min-h-9 rounded-lg border border-white/10 px-3 text-xs font-semibold text-slate-300 hover:bg-white/5 disabled:opacity-50" disabled={busy} onClick={() => void resolveWarning(warning.id)}>Resolve</button> : null}</div><h3 className="mt-3 font-semibold">{warning.title}</h3><p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">{warning.message}</p></article>)}
        {!data.warnings.length ? <p className="rounded-xl border border-dashed border-white/10 p-5 text-sm text-slate-400">No notices have been added.</p> : null}
      </div>
    </section>
  </section>;
}
