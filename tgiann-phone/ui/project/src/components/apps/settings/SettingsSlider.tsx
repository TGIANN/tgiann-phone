import { useRef } from "react";
import type { LucideIcon } from "lucide-react";
import { useSettingsTheme } from "@/components/apps/settings/theme";

interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  /** Called on release — the moment to persist to the server. */
  onCommit?: () => void;
}

export function Slider({ value, onChange, onCommit }: SliderProps) {
  const t = useSettingsTheme();
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const rectRef = useRef<DOMRect | null>(null);

  const valueAt = (clientX: number) => {
    const rect = rectRef.current;
    if (!rect) return value;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  };

  return (
    <div
      ref={trackRef}
      className="relative h-[calc(var(--u)*16)] w-full cursor-pointer touch-none"
      onPointerDown={(e) => {
        dragging.current = true;
        rectRef.current = trackRef.current?.getBoundingClientRect() ?? null;
        (e.target as Element).setPointerCapture(e.pointerId);
        onChange(valueAt(e.clientX));
      }}
      onPointerMove={(e) => {
        if (dragging.current) onChange(valueAt(e.clientX));
      }}
      onPointerUp={() => {
        dragging.current = false;
        onCommit?.();
      }}
    >
      <span className="absolute inset-x-0 top-1/2 h-[calc(var(--u)*2)] -mt-[calc(var(--u)*1)] rounded-full" style={{ background: t.divider }} />
      <span
        className="absolute inset-x-0 top-1/2 h-[calc(var(--u)*2)] -mt-[calc(var(--u)*1)] origin-left rounded-full bg-[#0089ff]"
        style={{ transform: `scaleX(${value})` }}
      />
      <span className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${value * 100}%)` }}>
        <span className="absolute top-1/2 left-0 size-[calc(var(--u)*16)] rounded-full bg-[#0089ff] -translate-x-1/2 -translate-y-1/2" />
      </span>
    </div>
  );
}

interface SliderRowProps extends SliderProps {
  icon: LucideIcon;
  label: string;
}

/** Sound-page row: round icon chip left, label + slider right. */
export function SliderRow({ icon: Icon, label, ...slider }: SliderRowProps) {
  const t = useSettingsTheme();
  return (
    <div className="flex w-full items-center gap-[calc(var(--u)*12)]">
      <span className="flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center rounded-full" style={{ background: t.card }}>
        <Icon className="w-[calc(var(--u)*20)]" strokeWidth={2} style={{ color: t.text }} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*4)] pr-[calc(var(--u)*14)]">
        <span className="text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
          {label}
        </span>
        <Slider {...slider} />
      </div>
    </div>
  );
}
