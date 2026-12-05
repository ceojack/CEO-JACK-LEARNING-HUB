"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatWorldTime } from "@/src/utils/world-time";

type AnalyticsRange = "week" | "month" | "year";
type Point = { key: string; label: string; signups: number; activeUsers: number };
type AnalyticsData = {
  range: AnalyticsRange;
  weekStartsOn: "Sunday";
  timezone: "UTC";
  points: Point[];
  totals: { users: number; learners: number; newUsers: number; activeUsers: number | null; activeNow: number | null; activeSeconds: number | null };
  activityAvailable: boolean;
};

const panel = "rounded-2xl border border-white/[.08] bg-[#10182a]/90 p-5 shadow-[0_18px_50px_rgba(0,0,0,.12)] sm:p-7";
const rangeLabels: Record<AnalyticsRange, string> = { week: "This week", month: "Last 30 days", year: "Last 12 months" };

function dateRangeLabel(range: AnalyticsRange) {
  if (range === "week") return "Sunday through Saturday";
  if (range === "month") return "Daily totals for the last 30 days";
  return "Monthly totals for the last 12 months";
}

function BarChart({ points, valueKey, color, label }: { points: Point[]; valueKey: "signups" | "activeUsers"; color: "violet" | "emerald"; label: string }) {
  const maximum = Math.max(1, ...points.map((point) => point[valueKey]));
  const barColor = color === "violet" ? "from-violet-500 to-violet-300" : "from-emerald-600 to-emerald-300";
  const minWidth = points.length > 7 ? Math.max(600, points.length * 36) : undefined;

  return <div className="overflow-x-auto rounded-xl border border-white/[.06] bg-[#0b1220]/45 p-3 sm:p-4">
    <div role="group" aria-label={`${label} bar chart. Bar heights are relative to the largest value in this range.`} className="relative h-[240px]" style={{ minWidth: minWidth ? `${minWidth}px` : "100%" }}>
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-8 pt-5" aria-hidden="true">{[0, 1, 2, 3].map((line) => <div key={line} className="border-t border-dashed border-white/[.07]" />)}</div>
      <div className="relative grid h-full items-end gap-2" style={{ gridTemplateColumns: `repeat(${points.length}, minmax(28px, 1fr))` }}>
        {points.map((point) => {
          const value = point[valueKey];
          const height = value > 0 ? Math.max(5, value / maximum * 100) : 0;
          return <div key={point.key} className="group flex h-full min-w-0 flex-col items-center justify-end gap-2">
            <span className="text-[10px] font-semibold tabular-nums text-slate-200">{value}</span>
            <div className="flex min-h-0 w-full flex-1 items-end justify-center"><div title={`${point.label}: ${value}`} className={`w-full max-w-8 rounded-t-md bg-gradient-to-t ${barColor} transition-[height] duration-500 group-hover:brightness-110`} style={{ height: `${height}%` }} /></div>
            <span className="whitespace-nowrap text-[9px] text-slate-400">{point.label}</span>
          </div>;
        })}
      </div>
    </div>
    <ol className="sr-only">{points.map((point) => <li key={point.key}>{point.label}: {point[valueKey]} {label.toLowerCase()}</li>)}</ol>
    {points.length === 0 ? <p className="p-6 text-center text-xs text-slate-500">No data in this period yet.</p> : null}
  </div>;
}

function formatDuration(seconds: number | null | undefined) {
  if (seconds == null) return "Unavailable";
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function exportCsv(data: AnalyticsData) {
  const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const lines = [
    ["Period", "New signups", "Active users"],
    ...data.points.map((point) => [point.label, point.signups, point.activeUsers]),
  ].map((row) => row.map(quote).join(","));
  const blobUrl = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = `ceo-jack-analytics-${data.range}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(blobUrl);
}

export function AnalyticsClient() {
  const [range, setRange] = useState<AnalyticsRange>("week");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/analytics?range=${range}`, { cache: "no-store" });
      const result = await response.json() as AnalyticsData & { error?: string };
      if (!response.ok) throw new Error(result.error || "Analytics could not be loaded.");
      setData(result);
      setLastUpdated(new Date());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Analytics could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => void load(), 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const cards = useMemo(() => [
    { label: "Total accounts", value: data?.totals.users, icon: "◎", tone: "text-sky-200", hint: "Learners and admins" },
    { label: "Total learners", value: data?.totals.learners, icon: "♙", tone: "text-indigo-200", hint: "Learner accounts" },
    { label: "New signups", value: data?.totals.newUsers, icon: "↗", tone: "text-violet-200", hint: rangeLabels[range] },
    { label: "Active users", value: data?.totals.activeUsers, icon: "◉", tone: "text-emerald-200", hint: "Unique accounts in period" },
    { label: "Online now", value: data?.totals.activeNow, icon: "●", tone: "text-amber-200", hint: "Active within 2 minutes" },
    { label: "Tracked learning time", value: formatDuration(data?.totals.activeSeconds), icon: "◷", tone: "text-pink-200", hint: rangeLabels[range] },
  ], [data, range]);

  return <section className="space-y-7 text-white">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="mb-2 text-[10px] font-bold tracking-[.18em] text-indigo-300">WORKSPACE</p><h1 className="text-3xl font-semibold tracking-[-.04em] sm:text-4xl">Analytics</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Understand account growth and learner activity across your learning hub.</p></div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Analytics time range">
        {(["week", "month", "year"] as const).map((item) => <button key={item} type="button" aria-pressed={range === item} onClick={() => setRange(item)} className={`min-h-10 rounded-xl border px-3 text-xs font-semibold transition ${range === item ? "border-indigo-300/30 bg-indigo-400/15 text-indigo-100" : "border-white/10 bg-white/[.03] text-slate-400 hover:text-white"}`}>{rangeLabels[item]}</button>)}
        <button type="button" onClick={() => void load()} disabled={loading} className="min-h-10 rounded-xl border border-white/10 px-3 text-xs font-semibold text-slate-300 hover:bg-white/[.05] disabled:opacity-50">{loading ? "Refreshing…" : "Refresh"}</button>
        <button type="button" onClick={() => data && exportCsv(data)} disabled={!data || loading} className="min-h-10 rounded-xl bg-indigo-500 px-3 text-xs font-semibold text-white hover:bg-indigo-400 disabled:opacity-50">Export CSV</button>
      </div>
    </header>

    {error ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300/20 bg-rose-400/[.07] p-5 text-sm text-rose-100"><span>{error}</span><button type="button" onClick={() => void load()} className="min-h-10 rounded-lg border border-white/10 px-3 text-xs font-semibold">Retry</button></div> : null}

    <div className="grid gap-3 min-[520px]:grid-cols-2 xl:grid-cols-3" aria-label="User analytics summary">
      {cards.map((card) => <article key={card.label} className={`${panel} min-h-[142px]`}><div className="flex items-center justify-between"><p className="text-xs font-medium text-slate-400">{card.label}</p><span className={`grid size-9 place-items-center rounded-xl bg-white/[.045] text-lg ${card.tone}`}>{card.icon}</span></div><p className="mt-4 text-3xl font-semibold tracking-tight">{loading && !data ? <span className="inline-block h-8 w-14 animate-pulse rounded bg-white/10" aria-label="Loading"/> : card.value ?? 0}</p><p className="mt-1 text-[10px] text-slate-500">{card.hint}</p></article>)}
    </div>

    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"><p>{dateRangeLabel(range)} · the weekly view begins Sunday (UTC).</p><p>{lastUpdated ? `Last refreshed ${formatWorldTime(lastUpdated)}` : "Updating…"} · refreshes automatically every minute</p></div>

    <section className={panel} aria-labelledby="signups-chart-title">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 id="signups-chart-title" className="text-base font-semibold">New signups</h2><p className="mt-1 text-xs text-slate-500">New accounts created in each day or month.</p></div><span className="rounded-full bg-violet-300/10 px-3 py-1 text-xs font-semibold text-violet-200">{data?.totals.newUsers ?? 0} in period</span></div>
      {loading && !data ? <div className="h-[270px] animate-pulse rounded-xl bg-white/[.025]" aria-label="Loading signups chart"/> : data ? <BarChart points={data.points} valueKey="signups" color="violet" label="new signups"/> : null}
      <p className="mt-3 text-[10px] leading-5 text-slate-500">Each bar is the number of accounts created in that time period. The value above the bar is the exact count.</p>
    </section>

    <section className={panel} aria-labelledby="active-chart-title">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 id="active-chart-title" className="text-base font-semibold">Active users</h2><p className="mt-1 text-xs text-slate-500">Unique accounts that recorded learning activity in each day or month.</p></div><span className="rounded-full bg-emerald-300/10 px-3 py-1 text-xs font-semibold text-emerald-200">{data?.totals.activeUsers ?? "—"} in period</span></div>
      {loading && !data ? <div className="h-[270px] animate-pulse rounded-xl bg-white/[.025]" aria-label="Loading active users chart"/> : data ? <BarChart points={data.points} valueKey="activeUsers" color="emerald" label="active users"/> : null}
      <p className="mt-3 text-[10px] leading-5 text-slate-500">A person is counted once per day or month, even if they return many times. “Online now” counts users with tracker activity in the last two minutes.</p>
    </section>

    {!data?.activityAvailable && !loading ? <p className="rounded-xl border border-amber-300/15 bg-amber-300/[.05] px-4 py-3 text-xs leading-5 text-amber-100">User signup data is available, but activity tracking could not be read. Confirm the daily activity table and admin read policy are applied.</p> : null}
    <p className="text-xs leading-5 text-slate-500">These reports measure account and learning activity recorded by CEO JACK Learning Hub. They do not currently count anonymous visitors, page views, traffic sources, or device types.</p>
  </section>;
}
