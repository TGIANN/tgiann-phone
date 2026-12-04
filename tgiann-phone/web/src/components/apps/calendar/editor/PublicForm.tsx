import { CalendarDays, Clock, ImageIcon, Info } from "lucide-react";
import CategoryIcon from "@/components/apps/calendar/CategoryIcon";
import { useCategoryLabel } from "@/components/apps/calendar/useCalendarData";
import RemoteImage from "@/components/RemoteImage";
import { useLang } from "@/hooks/useLang";
import { InputRow, PickerRow, TextAreaRow } from "./EditorFields";
import { LIMITS, formatClock, formatDate, formatLongDay, isImageUrl, useEditorLocale } from "./editorUtils";
import { useEditorTokens } from "./editorTokens";
import { CoordsPicker } from "./LocationPick";
import TitleCard from "./TitleCard";
import type { PublicDraft } from "./usePublicDraft";
import type { PickerId } from "./EditorSheets";

const ICON = "size-[calc(var(--u)*24)]";

/** tgiann-event fields: image, date + start (no end), type, Markdown description, required coordinates. */
export default function PublicForm({ draft, onPick, needApproval }: { draft: PublicDraft; onPick: (id: PickerId) => void; needApproval: boolean }) {
  const lang = useLang();
  const tk = useEditorTokens();
  const loc = useEditorLocale();
  const catLabel = useCategoryLabel();
  const { errors } = draft;
  const type = draft.types.find((t) => t.id === draft.category);

  return (
    <>
      <TitleCard title={draft.title} onTitle={draft.setTitle} maxLength={LIMITS.publicTitle} subtitle={formatLongDay(draft.day, loc)} error={errors.title} />
      <span aria-hidden className="mt-[calc(var(--u)*20)] block h-px" style={{ background: tk.divider }} />
      <InputRow
        label={lang("UI_CAL_ED_IMAGE")}
        value={draft.image}
        onChange={draft.setImage}
        placeholder={lang("UI_CAL_ED_IMAGE_PH")}
        maxLength={LIMITS.image}
        inputMode="url"
        icon={<ImageIcon className={ICON} strokeWidth={1.5} />}
        error={errors.image}
      >
        {isImageUrl(draft.url) && !draft.blocked && (
          <div className="pb-[calc(var(--u)*14)]">
            <RemoteImage
              src={draft.url}
              label={lang("UI_CAL_ED_IMAGE_BROKEN")}
              iconSize={28}
              className="aspect-video w-full rounded-[calc(var(--u)*12)] object-cover"
            />
          </div>
        )}
      </InputRow>
      <PickerRow label={lang("UI_CAL_ED_DATE")} value={formatDate(draft.day, loc)} icon={<CalendarDays className={ICON} strokeWidth={1.5} />} onPress={() => onPick("pubDate")} />
      <PickerRow label={lang("UI_CAL_ED_START_TIME")} value={formatClock(draft.startMin, loc)} icon={<Clock className={ICON} strokeWidth={1.5} />} onPress={() => onPick("pubTime")} error={errors.start} />
      <PickerRow
        label={lang("UI_CAL_ED_TYPE")}
        value={
          <span className="flex items-center gap-[calc(var(--u)*6)]">
            {type && <CategoryIcon category={type} size={20} />}
            {catLabel(type)}
          </span>
        }
        onPress={() => onPick("type")}
        error={errors.category}
      />
      <TextAreaRow
        label={lang("UI_CAL_ED_DESCRIPTION")}
        value={draft.description}
        onChange={draft.setDescription}
        placeholder={lang("UI_CAL_ED_DESCRIPTION_PH")}
        maxLength={LIMITS.publicDescription}
        hint={lang("UI_CAL_ED_MARKDOWN_HINT")}
        error={errors.description}
      />
      <CoordsPicker coords={draft.coords} onChange={draft.setCoords} error={errors.coords} />
      {needApproval && (
        <p className="flex items-start gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*12)] p-[calc(var(--u)*12)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ background: tk.card, color: tk.muted }}>
          <Info className="mt-[calc(var(--u)*1)] size-[calc(var(--u)*16)] shrink-0" strokeWidth={2} style={{ color: tk.accent }} />
          {lang("UI_CAL_ED_APPROVAL_NOTE")}
        </p>
      )}
    </>
  );
}
