import { useEffect, useRef } from "react";
import { useAppSelector } from "@/app/hooks";

/* FiveM's CEF only redraws the rectangle it believes changed. The anti-aliased edges of moving layers (app zoom,
   page pushes, sheets, popups) can land a pixel outside it, and those leftovers stay on screen as thin grey lines,
   visible on light backgrounds. A nearly clear full-page layer that changes its opacity marks the whole page as
   changed, so the next frame is drawn in full and the leftovers go. It only touches the compositor. */

const IDLE_MS = 800;
const SETTLE_MS = 160;
const AFTER_CLOSE_MS = [300, 700, 1200];

export default function RepaintSweeper() {
  const open = useAppSelector((s) => s.phone.open);
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let flip = false;
    const sweep = () => {
      flip = !flip;
      if (layer.current) layer.current.style.opacity = flip ? "0.002" : "0.001";
    };

    if (!open) {
      const timers = AFTER_CLOSE_MS.map((ms) => window.setTimeout(sweep, ms));
      return () => timers.forEach((id) => window.clearTimeout(id));
    }

    let settle = 0;
    const soon = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(sweep, SETTLE_MS);
    };
    const idle = window.setInterval(sweep, IDLE_MS);
    const events = ["pointerup", "wheel", "transitionend", "animationend", "keyup"] as const;
    events.forEach((name) => document.addEventListener(name, soon, { capture: true, passive: true }));
    return () => {
      window.clearInterval(idle);
      window.clearTimeout(settle);
      events.forEach((name) => document.removeEventListener(name, soon, { capture: true }));
    };
  }, [open]);

  return (
    <div
      ref={layer}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[2147483647] bg-black [will-change:opacity]"
      style={{ opacity: 0.001 }}
    />
  );
}
