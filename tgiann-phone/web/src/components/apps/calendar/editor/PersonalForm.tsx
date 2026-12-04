import { Bell, CalendarDays, Clock, MapPin } from "lucide-react";
import CategoryIcon from "@/components/apps/calendar/CategoryIcon";
import { useCategoryLabel } from "@/components/apps/calendar/useCalendarData";
import { useLang } from "@/hooks/useLang";
import { InputRow, PickerRow, SwitchRow, TextAreaRow } from "./EditorFields";
import { LIMITS, formatClock, formatDate, formatLongDay, reminderText, useEditorLocale } from "./editorUtils";
import { useEditorTokens } from "./editorTokens";
import { PinChip } from "./LocationPick";
import TitleCard from "./TitleCard";
import type { PersonalDraft } from "./usePersonalDraft";
import type { PickerId } from "./EditorSheets";

const ICON = "size-[calc(var(--u)*24)]";

/** Personal event fields (Figma 249:1771 rows plus all-day, multi-day and reminder). */
export default function PersonalForm({ draft, onPick }: { draft: PersonalDraft; onPick: (id: PickerId) => void }) {
  const lang = useLang();
  const tk = useEditorTokens();
  const loc = useEditorLocale();
  const catLabel = useCategoryLabel();
  const { errors } = draft;
  const category = draft.categories.find((c) => c.id === draft.category);
  const endError = errors.end;

  return (
    <>
      <TitleCard title={draft.title} onTitle={draft.setTitle} maxLength={LIMITS.personalTitle} subtitle={formatLongDay(draft.day, loc)} error={errors.title} />
      <span aria-hidden className="mt-[calc(var(--u)*20)] block h-px" style={{ background: tk.divider }} />
      <PickerRow label={lang("UI_CAL_ED_DATE")} value={formatDate(draft.day, loc)} icon={<CalendarDays className={ICON} strokeWidth={1.5} />} onPress={() => onPick("date")} />
      {draft.multiDay && (
        <PickerRow
          label={lang("UI_CAL_ED_END_DATE")}
          value={formatDate(draft.endDay, loc)}
          icon={<CalendarDays className={ICON} strokeWidth={1.5} />}
          onPress={() => onPick("endDate")}
          error={draft.allDay ? endError : undefined}
        />
      )}
      {!draft.allDay && (
        <>
          <PickerRow label={lang("UI_CAL_ED_START_TIME")} value={formatClock(draft.startMin, loc)} icon={<Clock className={ICON} strokeWidth={1.5} />} onPress={() => onPick("start")} />
          <PickerRow label={lang("UI_CAL_ED_END_TIME")} value={formatClock(draft.endMin, loc)} icon={<Clock className={ICON} strokeWidth={1.5} />} onPress={() => onPick("end")} error={endError} />
        </>
      )}
      <SwitchRow label={lang("UI_CAL_ED_ALL_DAY")} on={draft.allDay} onToggle={draft.setAllDay} />
      <SwitchRow label={lang("UI_CAL_ED_MULTI_DAY")} on={draft.multiDay} onToggle={draft.setMultiDay} />
      <InputRow
        label={lang("UI_CAL_ED_LOCATION")}
        value={draft.location}
        onChange={draft.setLocation}
        placeholder={lang("UI_CAL_ED_LOCATION_PH")}
        maxLength={LIMITS.location}
        icon={<MapPin className={ICON} strokeWidth={1.5} />}
        error={errors.location}
      >
        <PinChip coords={draft.coords} onChange={draft.setCoords} />
      </InputRow>
      <PickerRow
        label={lang("UI_CAL_ED_CATEGORY")}
        value={
          <span className="flex items-center gap-[calc(var(--u)*6)]">
            {category && <CategoryIcon category={category} size={20} />}
            {catLabel(category)}
          </span>
        }
        onPress={() => onPick("category")}
        error={errors.category}
      />
      <PickerRow label={lang("UI_CAL_ED_REMINDER")} value={reminderText(draft.reminder, lang)} icon={<Bell className={ICON} strokeWidth={1.5} />} onPress={() => onPick("reminder")} />
      <TextAreaRow
        label={lang("UI_CAL_ED_DESCRIPTION")}
        value={draft.description}
        onChange={draft.setDescription}
        placeholder={lang("UI_CAL_ED_DESCRIPTION_PH")}
        maxLength={LIMITS.personalDescription}
        error={errors.description}
      />
    </>
  );
}
