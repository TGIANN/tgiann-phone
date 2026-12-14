import { useRef } from "react";
import { useAppSelector } from "@/app/hooks";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { formatVoicePosition } from "@/components/apps/voice/voiceUtils";

interface VoiceProgressProps {
  positionMs: number;
  durationMs: number;
  onSeek: (ms: number) => void;
  /** Colors on a blue chat bubble. */
  onAccent?: boolean;
}

/** Position, seek track and total length (Figma 36:1301). Drag anywhere on the track to seek. */
export default function VoiceProgress({ positionMs, durationMs, onSeek, onAccent = false }: VoiceProgressProps) {
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const trackRef = useRef<HTMLDivElement>(null);
  const ratio = durationMs > 0 ? Math.min(1, positionMs / durationMs) : 0;
  const ink = onAccent ? "#ffffff" : t.text;
  const rail = onAccent ? "rgba(255,255,255,0.35)" : dark ? "rgba(255,255,255,0.2)" : "rgba(17,17,17,0.15)";
  const label = onAccent ? "rgba(255,255,255,0.8)" : t.muted;

  const seekAt = (clientX: number) => {
    const el = trackRef.current;
    if (!el || durationMs <= 0) return;
    const rect = el.getBoundingClientRect();
    const r = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(r * durationMs);
  };

  return (
    <div className="flex items-center gap-[calc(var(--u)*12)]">
      <span className="w-[calc(var(--u)*40)] shrink-0 text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] tabular-nums" style={{ color: label }}>
        {formatVoicePosition(positionMs, durationMs)}
      </span>
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          seekAt(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons & 1) seekAt(e.clientX);
        }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-[calc(var(--u)*20)] flex-1 cursor-pointer items-center"
      >
        <span className="absolute inset-x-0 h-[calc(var(--u)*2)] rounded-full" style={{ background: rail }} />
        <span className="absolute inset-x-0 h-[calc(var(--u)*2)] origin-left rounded-full" style={{ background: ink, transform: `scaleX(${ratio})` }} />
        <span className="pointer-events-none absolute inset-0 flex items-center" style={{ transform: `translateX(${ratio * 100}%)` }}>
          <span className="size-[calc(var(--u)*8)] rounded-full -translate-x-1/2" style={{ background: ink }} />
        </span>
      </div>
      <span className="shrink-0 text-right text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] tabular-nums" style={{ color: label }}>
        {formatVoicePosition(durationMs, durationMs)}
      </span>
    </div>
  );
}
