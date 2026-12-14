import { useState, type CSSProperties } from "react";
import { useLang } from "@/hooks/useLang";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import DurationWheel from "@/components/apps/clock/common/DurationWheel";
import { openClockSheet, useClockStore } from "@/components/apps/clock/clockStore";
import { addPreset } from "@/components/apps/clock/clockActions";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

const MAX_LABEL = 40;
const DEFAULT_SECONDS = 300;

/** New saved timer: a name and a length. */
export default function PresetSheet({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const open = useClockStore((s) => s.sheet?.kind === "preset");
  const full = useClockStore((s) => s.presets.length >= s.config.maxPresets);
  const [label, setLabel] = useState("");
  const [seconds, setSeconds] = useState(DEFAULT_SECONDS);

  const close = () => {
    openClockSheet(null);
    setLabel("");
    setSeconds(DEFAULT_SECONDS);
  };

  const save = () => {
    if (seconds <= 0 || full) return;
    addPreset(label, seconds);
    close();
  };

  return (
    <Sheet open={open} onClose={close} title={lang("UI_CLOCK_MENU_ADD_TIMER")} theme="clock" background={t.sheet}>
      <div
        className="flex flex-col gap-[calc(var(--u)*18)] px-[calc(var(--u)*18)] pb-[calc(var(--u)*28)]"
        style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})`, "--field-focus": t.accent } as CSSProperties}
      >
        <DurationWheel value={seconds} onChange={setSeconds} color={t.text} rowH={50} size={40} />
        <input
          value={label}
          maxLength={MAX_LABEL}
          placeholder={lang("UI_CLOCK_PRESET_NAME_PH")}
          aria-label={lang("UI_CLOCK_LABEL")}
          spellCheck={false}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") save();
          }}
          className="h-[calc(var(--u)*44)] rounded-[calc(var(--u)*12)] border border-transparent px-[calc(var(--u)*14)] text-[calc(var(--u)*15)] outline-none transition-colors duration-150 focus:border-[var(--field-focus)]"
          style={{ background: t.field, color: t.text }}
        />
        <button
          type="button"
          disabled={seconds <= 0 || full}
          onClick={save}
          className="h-[calc(var(--u)*50)] cursor-pointer rounded-[calc(var(--u)*14)] text-[calc(var(--u)*15)] font-semibold text-white transition duration-150 hover:brightness-110 active:scale-97 disabled:cursor-default disabled:opacity-40 disabled:hover:brightness-100"
          style={{ background: t.accent }}
        >
          {lang(full ? "UI_CLOCK_PRESET_LIMIT" : "UI_CLOCK_SAVE")}
        </button>
      </div>
    </Sheet>
  );
}
