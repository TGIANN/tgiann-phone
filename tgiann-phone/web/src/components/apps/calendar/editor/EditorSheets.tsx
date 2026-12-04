import { useToday } from "@/components/home/widgets/calendarModel";
import { useLang } from "@/hooks/useLang";
import { useCategoryLabel } from "@/components/apps/calendar/useCalendarData";
import DateSheet from "./DateSheet";
import OptionSheet from "./OptionSheet";
import TimeSheet from "./TimeSheet";
import { LIMITS, addDays, reminderText, startOfDay } from "./editorUtils";
import type { PersonalDraft } from "./usePersonalDraft";
import type { PublicDraft } from "./usePublicDraft";

export type PickerId = "date" | "endDate" | "start" | "end" | "category" | "reminder" | "pubDate" | "pubTime" | "type";

interface EditorSheetsProps {
  picker: PickerId | null;
  onClose: () => void;
  personal: PersonalDraft;
  pub: PublicDraft;
}

const NONE = "none";

/** Every picker sheet of the editor; `picker` says which one is up. */
export default function EditorSheets({ picker, onClose, personal, pub }: EditorSheetsProps) {
  const lang = useLang();
  const catLabel = useCategoryLabel();
  const today = startOfDay(useToday().getTime());
  const pick = <T,>(apply: (value: T) => void) => (value: T) => {
    apply(value);
    onClose();
  };

  const categories = personal.categories.map((c) => ({ id: c.id, label: catLabel(c), category: c }));
  const types = pub.types.map((c) => ({ id: c.id, label: catLabel(c), category: c }));
  const reminders = [{ id: NONE, label: reminderText(null, lang) }, ...personal.reminderOptions.map((m) => ({ id: String(m), label: reminderText(m, lang) }))];

  return (
    <>
      <DateSheet open={picker === "date"} onClose={onClose} title={lang("UI_CAL_ED_DATE")} value={personal.day} onSelect={pick(personal.setDay)} />
      <DateSheet
        open={picker === "endDate"}
        onClose={onClose}
        title={lang("UI_CAL_ED_END_DATE")}
        value={personal.endDay}
        min={personal.day}
        max={addDays(personal.day, LIMITS.spanDays)}
        onSelect={pick(personal.setEndDay)}
      />
      <TimeSheet open={picker === "start"} onClose={onClose} title={lang("UI_CAL_ED_START_TIME")} value={personal.startMin} onSelect={pick(personal.setStartMin)} />
      <TimeSheet open={picker === "end"} onClose={onClose} title={lang("UI_CAL_ED_END_TIME")} value={personal.endMin} onSelect={pick(personal.setEndMin)} />
      <OptionSheet open={picker === "category"} onClose={onClose} title={lang("UI_CAL_ED_CATEGORY")} options={categories} value={personal.category} onSelect={pick(personal.setCategory)} />
      <OptionSheet
        open={picker === "reminder"}
        onClose={onClose}
        title={lang("UI_CAL_ED_REMINDER")}
        options={reminders}
        value={personal.reminder === null ? NONE : String(personal.reminder)}
        onSelect={pick((id: string) => personal.setReminder(id === NONE ? null : Number(id)))}
      />
      <DateSheet
        open={picker === "pubDate"}
        onClose={onClose}
        title={lang("UI_CAL_ED_DATE")}
        value={pub.day}
        min={today}
        max={addDays(today, LIMITS.aheadDays)}
        onSelect={pick(pub.setDay)}
      />
      <TimeSheet open={picker === "pubTime"} onClose={onClose} title={lang("UI_CAL_ED_START_TIME")} value={pub.startMin} onSelect={pick(pub.setStartMin)} />
      <OptionSheet open={picker === "type"} onClose={onClose} title={lang("UI_CAL_ED_TYPE")} options={types} value={pub.category} onSelect={pick(pub.setCategory)} />
    </>
  );
}
