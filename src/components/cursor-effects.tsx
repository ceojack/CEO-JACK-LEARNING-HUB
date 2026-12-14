"use client";

import { useEffect } from "react";

const SURFACE_SELECTOR = '[data-cursor-reactive], [class*="card"], [class*="panel"]';
const CONTROL_SELECTOR = "a[href], button:not(:disabled), [role='button']";

/** Adds a low-key pointer glow and hover response on desktop-only surfaces. */
export function CursorEffects() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const aura = document.querySelector<HTMLElement>("[data-cursor-aura]");
    if (!aura) return;

    let activeSurface: Element | null = null;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    let pointerTarget: Element | null = null;

    const clearActiveSurface = () => {
      pointerTarget = null;
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      activeSurface?.classList.remove("cursor-spotlit");
      activeSurface = null;
      aura.dataset.active = "false";
    };

    const updatePointer = () => {
      frame = 0;
      aura.style.setProperty("--pointer-x", `${pointerX}px`);
      aura.style.setProperty("--pointer-y", `${pointerY}px`);
      aura.dataset.active = "true";

      const nextSurface = pointerTarget?.closest(SURFACE_SELECTOR) ?? null;
      if (nextSurface !== activeSurface) {
        activeSurface?.classList.remove("cursor-spotlit");
        activeSurface = nextSurface;
        activeSurface?.classList.add("cursor-spotlit");
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") {
        clearActiveSurface();
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;

      const surface = target.closest(SURFACE_SELECTOR);
      const control = target.closest(CONTROL_SELECTOR);
      if (!surface && !control) {
        clearActiveSurface();
        return;
      }

      pointerX = event.clientX;
      pointerY = event.clientY;
      pointerTarget = target;
      if (!frame) frame = window.requestAnimationFrame(updatePointer);
    };

    const onPointerLeave = () => {
      clearActiveSurface();
    };

    const onPointerOut = (event: PointerEvent) => {
      if (!event.relatedTarget) onPointerLeave();
    };

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerout", onPointerOut, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    document.documentElement.dataset.pointerEffects = "on";

    return () => {
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerOut);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      if (frame) window.cancelAnimationFrame(frame);
      clearActiveSurface();
      delete document.documentElement.dataset.pointerEffects;
    };
  }, []);

  return <div className="cursor-aura" data-cursor-aura data-active="false" aria-hidden="true" />;
}
