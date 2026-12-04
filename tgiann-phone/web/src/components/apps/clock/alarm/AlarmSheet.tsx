import { useState, type CSSProperties } from "react";
import { useLang } from "@/hooks/useLang";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import TimeWheel from "@/components/apps/clock/common/TimeWheel";
import SoundPicker from "@/components/apps/clock/common/SoundPicker";
import { ClockSwitch } from "@/components/apps/clock/common/ClockControls";
import RepeatDays from "@/components/apps/clock/alarm/RepeatDays";
import { getClock, newClockId, openClockSheet, useClockStore } from "@/components/apps/clock/clockStore";
import { deleteAlarm, saveAlarm } from "@/components/apps/clock/clockActions";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";
import type { ClockAlarm } from "@/components/apps/clock/clockTypes";

const MAX_LABEL = 40;
const SECTION = "text-[calc(var(--u)*13)] font-medium";

function blankAlarm(): ClockAlarm {
  const now = new Date();
  return { id: newClockId(), hour: now.getHours(), minute: now.getMinutes(), days: 0, label: "", sound: getClock().config.sounds[0]?.id ?? "clock_radar", snooze: true, enabled: true };
}

/** Add / edit alarm: time wheel, repeat days, label, tone, snooze; Delete when editing. */
export default function AlarmSheet({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const sheet = useClockStore((s) => s.sheet);
  const open = sheet?.kind === "alarm";
  const editId = open ? sheet.id : null;
  const [draft, setDraft] = useState<ClockAlarm>(blankAlarm);
  const [shownFor, setShownFor] = useState<string | null | undefined>(undefined);

  const key = open ? (editId ?? "new") : undefined;
  if (key !== shownFor) {
    setShownFor(key);
    if (open) setDraft(getClock().alarms.find((a) => a.id === editId) ?? blankAlarm());
  }

  const patch = (p: Partial<ClockAlarm>) => setDraft((d) => ({ ...d, ...p }));
  const close = () => openClockSheet(null);

  return (
    <Sheet open={open} onClose={close} title={lang(editId ? "UI_CLOCK_EDIT_ALARM" : "UI_CLOCK_ADD_ALARM")} theme="clock" background={t.sheet}>
      <div
        className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*18)] pb-[calc(var(--u)*28)]"
        style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})`, "--field-focus": t.accent } as CSSProperties}
      >
        <TimeWheel hour={draft.hour} minute={draft.minute} onChange={(hour, minute) => patch({ hour, minute })} t={t} />
        <RepeatDays days={draft.days} onChange={(days) => patch({ days })} t={t} />
        <label className="flex flex-col gap-[calc(var(--u)*8)]">
          <span className={SECTION} style={{ color: t.muted }}>
            {lang("UI_CLOCK_LABEL")}
          </span>
          <input
            value={draft.label}
            maxLength={MAX_LABEL}
            placeholder={lang("UI_CLOCK_LABEL_PH")}
            spellCheck={false}
            onChange={(e) => patch({ label: e.target.value })}
            onKeyDown={(e) => e.stopPropagation()}
            className="h-[calc(var(--u)*44)] rounded-[calc(var(--u)*12)] border border-transparent px-[calc(var(--u)*14)] text-[calc(var(--u)*15)] outline-none transition-colors duration-150 focus:border-[var(--field-focus)]"
            style={{ background: t.field, color: t.text }}
          />
        </label>
        <div className="flex flex-col gap-[calc(var(--u)*8)]">
          <span className={SECTION} style={{ color: t.muted }}>
            {lang("UI_CLOCK_SOUND")}
          </span>
          <SoundPicker value={draft.sound} onChange={(sound) => patch({ sound })} t={t} />
        </div>
        <div className="flex items-center justify-between">
          <span className="flex flex-col">
            <span className="text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
              {lang("UI_CLOCK_SNOOZE")}
            </span>
            <span className="text-[calc(var(--u)*12)]" style={{ color: t.faint }}>
              {lang("UI_CLOCK_SNOOZE_HINT", getClock().config.snoozeMinutes)}
            </span>
          </span>
          <ClockSwitch on={draft.snooze} onToggle={(snooze) => patch({ snooze })} label={lang("UI_CLOCK_SNOOZE")} t={t} />
        </div>
        <div className="flex gap-[calc(var(--u)*10)]">
          {editId && (
            <button
              type="button"
              onClick={() => {
                deleteAlarm(editId);
                close();
              }}
              className="h-[calc(var(--u)*50)] flex-1 cursor-pointer rounded-[calc(var(--u)*14)] text-[calc(var(--u)*15)] font-semibold transition duration-150 hover:opacity-80 active:scale-97"
              style={{ background: t.field, color: t.danger }}
            >
              {lang("UI_CLOCK_DELETE_ALARM")}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              saveAlarm({ ...draft, label: draft.label.trim(), enabled: true });
              close();
            }}
            className="h-[calc(var(--u)*50)] flex-1 cursor-pointer rounded-[calc(var(--u)*14)] text-[calc(var(--u)*15)] font-semibold text-white transition duration-150 hover:brightness-110 active:scale-97"
            style={{ background: t.accent }}
          >
            {lang("UI_CLOCK_SAVE")}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
