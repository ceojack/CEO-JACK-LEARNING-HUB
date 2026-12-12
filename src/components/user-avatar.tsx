"use client";

import { useState } from "react";

export function UserAvatar({ src, className = "" }: { src?: string | null; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = src && failedSrc !== src ? src : null;

  return (
    <span className={`user-avatar relative ${className}`} aria-hidden="true">
      {imageSrc ? (
        <img
          src={imageSrc}
          alt=""
          className="absolute inset-0 h-full w-full rounded-[inherit] object-cover"
          onError={() => setFailedSrc(imageSrc)}
        />
      ) : (
        <svg viewBox="0 0 24 24" focusable="false" className="h-[55%] w-[55%] fill-none stroke-current stroke-[1.8]">
          <circle cx="12" cy="8" r="3.4" />
          <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
        </svg>
      )}
    </span>
  );
}
