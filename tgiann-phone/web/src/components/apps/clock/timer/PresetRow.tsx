import { memo, type CSSProperties } from "react";
import { Minus, Play } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import { formatHms } from "@/components/apps/clock/clockFormat";
import { deletePreset, startTimer } from "@/components/apps/clock/clockActions";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";
import type { ClockPreset } from "@/components/apps/clock/clockTypes";

const EDIT_SHIFT = 38;

/** Saved timer: label and length; a click starts it, edit mode slides a remove button in. */
function PresetRow({ preset, t, editing }: { preset: ClockPreset; t: ClockTheme; editing: boolean }) {
  const lang = useLang();
  return (
    <div className="relative mx-[calc(var(--u)*16)] h-[calc(var(--u)*46)] overflow-hidden rounded-[calc(var(--u)*12)]" style={{ background: t.card, boxShadow: t.cardShadow }}>
      <button
        type="button"
        disabled={editing}
        onClick={() => startTimer(preset.seconds, preset.label)}
        aria-label={lang("UI_CLOCK_START_PRESET", preset.label || formatHms(preset.seconds * 1000))}
        className="group absolute inset-0 flex cursor-pointer items-center justify-between gap-[calc(var(--u)*12)] px-[calc(var(--u)*12)] text-[calc(var(--u)*16)] transition duration-150 ease-out hover:bg-[var(--card-hover)] disabled:cursor-default disabled:hover:bg-transparent"
        style={{ "--card-hover": t.cardHover, color: t.text, transform: editing ? `translateX(calc(var(--u) * ${EDIT_SHIFT}))` : "translateX(0)" } as CSSProperties}
      >
        <span className="min-w-0 truncate">{preset.label || lang("UI_CLOCK_TIMER")}</span>
        <span className="flex shrink-0 items-center gap-[calc(var(--u)*8)] tabular-nums" style={{ marginRight: editing ? `calc(var(--u) * ${EDIT_SHIFT})` : undefined }}>
          {formatHms(preset.seconds * 1000)}
          {!editing && <Play className="size-[calc(var(--u)*14)] opacity-0 transition-opacity duration-150 group-hover:opacity-100" strokeWidth={0} fill={t.accent} />}
        </span>
      </button>
      <div className="absolute inset-y-0 left-[calc(var(--u)*8)] flex items-center transition-opacity duration-200" style={{ opacity: editing ? 1 : 0, pointerEvents: editing ? "auto" : "none" }}>
        <IconButton label={lang("UI_CLOCK_DELETE_TIMER")} size={26} bg={t.danger} color="#ffffff" onClick={() => deletePreset(preset.id)}>
          <Minus className="size-[calc(var(--u)*15)]" strokeWidth={3} />
        </IconButton>
      </div>
    </div>
  );
}

export default memo(PresetRow);
