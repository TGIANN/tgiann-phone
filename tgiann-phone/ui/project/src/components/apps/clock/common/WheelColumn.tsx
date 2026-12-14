import { useRef, type CSSProperties, type PointerEvent, type WheelEvent } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { useAnim } from "@/lib/anim";
import { uPx } from "@/lib/phoneUnits";
import { cn } from "@/lib/utils";
import { pad2 } from "@/components/apps/clock/clockFormat";

interface WheelColumnProps {
  /** Values 0..count-1, wrapping around. */
  count: number;
  value: number;
  onChange: (value: number) => void;
  label: string;
  color: string;
  format?: (value: number) => string;
  /** Row height and digit size in u. */
  rowH?: number;
  size?: number;
  className?: string;
}

const WHEEL_GAP_MS = 60;
const CLICK_SLOP_PX = 4;
/** Release momentum: how far (s) the flick's velocity carries before the column settles. */
const PROJECT_S = 0.12;
const MAX_FLING_ROWS = 12;
const ROWS = [-2, -1, 0, 1, 2];
const MASK = "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.3) 22%, #000 42%, #000 58%, rgba(0,0,0,0.3) 78%, transparent 100%)";

const wrap = (v: number, n: number) => ((v % n) + n) % n;

interface DragState {
  startY: number;
  start: number;
  lastY: number;
  lastT: number;
  velocity: number;
  moved: boolean;
}

/**
 * picker column for the mouse: wheel ticks, drag with 1:1 tracking and a flick that carries on,
 * a click on a faded neighbour, arrow keys. Values rise downward; the column rests on a spring.
 */
export default function WheelColumn({ count, value, onChange, label, color, format = pad2, rowH = 58, size = 48, className }: WheelColumnProps) {
  const anim = useAnim();
  const y = useMotionValue(0);
  const drag = useRef<DragState | null>(null);
  const wheelAt = useRef(0);
  const rowPx = () => rowH * uPx();

  const settle = (velocity = 0) => {
    animate(y, 0, { ...anim.clockWheel, velocity });
  };

  const shift = (rows: number, velocity = 0) => {
    if (rows === 0) return;
    onChange(wrap(value + rows, count));
    y.set(y.get() + rows * rowPx());
    settle(velocity);
  };

  const onWheel = (e: WheelEvent) => {
    if (Math.abs(e.deltaY) < 1 || e.timeStamp - wheelAt.current < WHEEL_GAP_MS) return;
    wheelAt.current = e.timeStamp;
    shift(e.deltaY > 0 ? 1 : -1);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    // A wheel inside a sheet must not start the sheet's drag-to-dismiss
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    y.stop();
    drag.current = { startY: e.clientY - y.get(), start: value, lastY: e.clientY, lastT: e.timeStamp, velocity: 0, moved: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.startY;
    if (Math.abs(e.clientY - d.lastY) > 0) {
      const dt = Math.max(1, e.timeStamp - d.lastT);
      d.velocity = ((e.clientY - d.lastY) / dt) * 1000;
      d.lastY = e.clientY;
      d.lastT = e.timeStamp;
    }
    if (!d.moved && Math.abs(dy) < CLICK_SLOP_PX) return;
    d.moved = true;
    const steps = Math.round(-dy / rowPx());
    const next = wrap(d.start + steps, count);
    if (next !== value) onChange(next);
    y.set(dy + steps * rowPx());
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) {
      const rect = e.currentTarget.getBoundingClientRect();
      const rows = Math.round((e.clientY - (rect.top + rect.height / 2)) / rowPx());
      shift(Math.max(-1, Math.min(1, rows)));
      return;
    }
    const stale = e.timeStamp - d.lastT > 80;
    const velocity = stale ? 0 : d.velocity;
    const fling = Math.max(-MAX_FLING_ROWS, Math.min(MAX_FLING_ROWS, Math.round(-(y.get() + velocity * PROJECT_S) / rowPx())));
    if (fling !== 0) shift(fling, velocity);
    else settle(velocity);
  };

  return (
    <div
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={value}
      aria-valuetext={format(value)}
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={(e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        e.stopPropagation();
        shift(e.key === "ArrowDown" ? 1 : -1);
      }}
      className={cn(
        "relative cursor-ns-resize touch-none select-none overflow-hidden rounded-[calc(var(--u)*14)] outline-none focus-visible:[outline:calc(var(--u)*2)_solid_var(--wheel-focus)]",
        className
      )}
      style={{ height: `calc(var(--u) * ${rowH * 3})`, WebkitMaskImage: MASK, maskImage: MASK, "--wheel-focus": color } as CSSProperties}
    >
      <motion.div className="absolute inset-0" style={{ y }}>
        {ROWS.map((offset) => (
          <span
            key={offset}
            className="absolute inset-x-0 flex items-center justify-center font-light tabular-nums"
            style={{
              top: `calc(var(--u) * ${rowH * (offset + 1)})`,
              height: `calc(var(--u) * ${rowH})`,
              fontSize: `calc(var(--u) * ${size})`,
              color,
            }}
          >
            {format(wrap(value + offset, count))}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
