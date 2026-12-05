"use client";

import { useEffect, useState } from "react";
import { formatWorldTime } from "@/src/utils/world-time";

export function LiveClock({ className = "" }: { className?: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const formattedTime = now ? formatWorldTime(now) : "--:--:-- UTC";

  return (
    <div className={`grid shrink-0 justify-items-end leading-tight ${className}`} aria-label={`World time in UTC: ${formattedTime}`}>
      <span className="text-[8px] font-bold tracking-[.12em] text-slate-500">WORLD TIME · UTC</span>
      <time className="mt-1 font-mono text-[11px] font-semibold tabular-nums text-slate-200 sm:text-xs" dateTime={now?.toISOString()}>
        {formattedTime}
      </time>
    </div>
  );
}
