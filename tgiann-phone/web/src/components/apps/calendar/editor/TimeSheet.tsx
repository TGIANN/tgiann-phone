import { useRef, useState } from "react";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import Segmented from "@/components/common/Segmented";
import { useLang } from "@/hooks/useLang";
import { pad2, parseClock, useEditorLocale } from "./editorUtils";
import { editorVars, useEditorTokens } from "./editorTokens";
import { ChipGrid, PrimaryButton } from "./SheetParts";

interface TimeSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Minutes after midnight. */
  value: number;
  onSelect: (minutes: number) => void;
}

const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const WHEEL_GAP_MS = 90;

/** Hour and 5-minute chip grids (click or mouse wheel) plus a typed field for exact times; 12h locales get AM/PM. */
export default function TimeSheet({ open, onClose, title, value, onSelect }: TimeSheetProps) {
  const lang = useLang();
  const tk = useEditorTokens();
  const loc = useEditorLocale();
  const [draft, setDraftRaw] = useState(value);
  const [text, setText] = useState("");
  const [shownOpen, setShownOpen] = useState(false);
  const wheelAt = useRef(0);

  const toText = (m: number) => (loc.hour12 ? `${(Math.floor(m / 60) % 12) || 12}:${pad2(m % 60)}` : `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`);
  const setDraft = (m: number) => {
    const next = ((m % 1440) + 1440) % 1440;
    setDraftRaw(next);
    setText(toText(next));
  };

  if (open !== shownOpen) {
    setShownOpen(open);
    if (open) {
      setDraftRaw(value);
      setText(toText(value));
    }
  }

  const hour = Math.floor(draft / 60);
  const minute = draft % 60;
  const pm = hour >= 12;
  const hours = loc.hour12 ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : Array.from({ length: 24 }, (_, i) => i);
  const hourValue = loc.hour12 ? hour % 12 || 12 : hour;
  const toHour24 = (h: number) => (loc.hour12 ? (h % 12) + (pm ? 12 : 0) : h);

  const commitText = () => {
    const parsed = parseClock(text, loc.hour12, pm);
    if (parsed === null) {
      setText(toText(draft));
      return null;
    }
    setDraft(parsed);
    return parsed;
  };

  const wheel = (e: React.WheelEvent, stepMinutes: number) => {
    if (Math.abs(e.deltaY) < 1 || e.timeStamp - wheelAt.current < WHEEL_GAP_MS) return;
    wheelAt.current = e.timeStamp;
    const dir = e.deltaY > 0 ? 1 : -1;
    if (stepMinutes === 60) setDraft(draft + dir * 60);
    else setDraft(hour * 60 + ((Math.floor(minute / 5) * 5 + dir * 5 + 60) % 60));
  };

  const done = (minutes = draft) => {
    onSelect(minutes);
  };

  return (
    <Sheet open={open} onClose={onClose} title={title} theme="calendar" background={tk.sheet}>
      <div className="flex flex-col gap-[calc(var(--u)*14)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*28)]" style={{ ...editorVars(tk), paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
        <div className="flex items-center gap-[calc(var(--u)*10)]">
          <input
            value={text}
            inputMode="numeric"
            maxLength={5}
            aria-label={title}
            placeholder={lang("UI_CAL_ED_TIME_PH")}
            onChange={(e) => setText(e.target.value.replace(/[^\d:.]/g, ""))}
            onBlur={commitText}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") {
                const parsed = commitText();
                if (parsed !== null) done(parsed);
              }
            }}
            className="h-[calc(var(--u)*52)] min-w-0 flex-1 rounded-[calc(var(--u)*14)] text-center text-[calc(var(--u)*28)] font-semibold tabular-nums outline-none focus-visible:[outline:calc(var(--u)*2)_solid_var(--ed-accent)] placeholder:text-[var(--ed-muted)]"
            style={{ background: tk.field, color: tk.text }}
          />
          {loc.hour12 && (
            <Segmented
              value={pm ? "pm" : "am"}
              options={[
                { value: "am", label: lang("UI_CAL_ED_AM") },
                { value: "pm", label: lang("UI_CAL_ED_PM") },
              ]}
              onChange={(v) => setDraft((hour % 12) * 60 + minute + (v === "pm" ? 720 : 0))}
              theme={tk.segmented}
              className="w-[calc(var(--u)*120)]"
            />
          )}
        </div>
        <ChipGrid label={lang("UI_CAL_ED_HOUR")} items={hours} value={hourValue} format={(h) => (loc.hour12 ? String(h) : pad2(h))} onPick={(h) => setDraft(toHour24(h) * 60 + minute)} onWheel={(e) => wheel(e, 60)} />
        <ChipGrid label={lang("UI_CAL_ED_MINUTE")} items={MINUTES} value={minute} format={pad2} onPick={(m) => setDraft(hour * 60 + m)} onWheel={(e) => wheel(e, 5)} />
        <PrimaryButton label={lang("UI_CAL_ED_DONE")} onPress={() => done()} />
      </div>
    </Sheet>
  );
}
