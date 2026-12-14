import { useRef, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import { hslToHex } from "@/components/appIcons/iconColor";

interface HueSliderProps {
  hue: number;
  /** Current tint, painted into the thumb. */
  color: string;
  label: string;
  onChange: (hue: number) => void;
}

export const HUE_SAT = 0.9;
export const HUE_LIGHT = 0.63;

const TRACK = `linear-gradient(90deg, ${Array.from({ length: 13 }, (_, i) => hslToHex(i * 30, HUE_SAT, HUE_LIGHT)).join(", ")})`;
const MAX = 359;
const WHEEL_STEP = 6;

const clampHue = (h: number) => Math.round(Math.min(MAX, Math.max(0, h)));

/** Rainbow hue track: drag (1:1 from pointer-down), mouse wheel and arrow keys. */
export default function HueSlider({ hue, color, label, onChange }: HueSliderProps) {
  const railRef = useRef<HTMLSpanElement>(null);
  const dragging = useRef(false);

  const fromPointer = (clientX: number) => {
    const rect = railRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    onChange(clampHue(((clientX - rect.left) / rect.width) * MAX));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus();
    fromPointer(e.clientX);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) fromPointer(e.clientX);
  };

  const onPointerUp = () => {
    dragging.current = false;
  };

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (delta !== 0) onChange(clampHue(hue + Math.sign(delta) * WHEEL_STEP));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 15 : 3;
    const next = { ArrowLeft: hue - step, ArrowDown: hue - step, ArrowRight: hue + step, ArrowUp: hue + step, Home: 0, End: MAX }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onChange(clampHue(next));
  };

  return (
    <div
      role="slider"
      data-sheet-nodrag
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={MAX}
      aria-valuenow={hue}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={onWheel}
      onKeyDown={onKeyDown}
      className="relative h-[calc(var(--u)*30)] w-full cursor-pointer touch-none rounded-full outline-none"
      style={{ background: TRACK, boxShadow: "inset 0 0 0 calc(var(--u)*0.5) rgba(0,0,0,0.12)" }}
    >
      <span ref={railRef} className="absolute inset-y-0 right-[calc(var(--u)*15)] left-[calc(var(--u)*15)]">
        <span className="absolute inset-0" style={{ transform: `translateX(${(hue / MAX) * 100}%)` }}>
          <span
            className="absolute top-[calc(var(--u)*1)] left-[calc(var(--u)*-14)] size-[calc(var(--u)*28)] rounded-full border-[calc(var(--u)*3)] border-solid border-[#ffffff] shadow-[0_calc(var(--u)*1)_calc(var(--u)*6)_rgba(0,0,0,0.35)]"
            style={{ background: color }}
          />
        </span>
      </span>
    </div>
  );
}
