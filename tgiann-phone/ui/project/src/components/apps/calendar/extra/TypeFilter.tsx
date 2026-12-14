import { useState, type CSSProperties } from "react";
import { ChevronDown, CircleCheck, ListFilter } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import type { CalendarCategory } from "@/types/calendar";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import CategoryIcon from "@/components/apps/calendar/CategoryIcon";
import { useCategoryLabel } from "@/components/apps/calendar/useCalendarData";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import { setBrowse, useExtraStore } from "@/components/apps/calendar/extra/extraStore";

const ROW_H = 56;
const ACTIONS_H = 44;
const MAX_H = 600;
const PAD_END = 24;

function SheetAction({ label, disabled, onPress, color }: { label: string; disabled: boolean; onPress: () => void; color: string }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPress}
      className="h-[calc(var(--u)*32)] cursor-pointer rounded-full px-[calc(var(--u)*10)] text-[calc(var(--u)*14)] font-semibold transition-opacity duration-150 hover:opacity-75 disabled:cursor-default disabled:opacity-35"
      style={{ color }}
    >
      {label}
    </button>
  );
}

/** Event type filter of the browse list: a pill showing the selection and a live multi-select sheet. */
export default function TypeFilter({ types }: { types: CalendarCategory[] }) {
  const t = useExtraTheme();
  const lang = useLang();
  const label = useCategoryLabel();
  const selected = useExtraStore((s) => s.browse.types);
  const [open, setOpen] = useState(false);

  const count = selected.length;
  const narrowed = count > 0 && count < types.length;
  const single = count === 1 ? types.find((type) => type.id === selected[0]) : undefined;
  const text = !narrowed ? lang("UI_CAL_BROWSE_ALL_TYPES") : single ? label(single) : lang("UI_CAL_BROWSE_TYPE_COUNT", count);
  const toggle = (id: string) => setBrowse({ types: selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id] });
  const sheetBg = t.dark ? "#1f2228" : "#ffffff";
  const height = Math.min(MAX_H, SHEET_TITLE_H + ACTIONS_H + types.length * ROW_H + PAD_END);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${lang("UI_CAL_BROWSE_TYPES")}: ${text}`}
        onClick={() => setOpen(true)}
        className="flex h-[calc(var(--u)*40)] max-w-[calc(var(--u)*170)] shrink-0 cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-full border px-[calc(var(--u)*12)] text-[calc(var(--u)*14)] font-medium transition-[border-color,transform,translate,scale,rotate] duration-150 hover:border-[var(--tf-accent)] active:scale-96"
        style={{ background: narrowed ? t.accentSoft : t.card, color: narrowed ? t.accent : t.text, borderColor: narrowed ? t.accent : t.border, "--tf-accent": t.accent } as CSSProperties}
      >
        {single ? <CategoryIcon category={single} size={22} className="-ml-[calc(var(--u)*5)]" /> : <ListFilter className="size-[calc(var(--u)*16)] shrink-0" strokeWidth={2.2} />}
        <span className="min-w-0 truncate">{text}</span>
        <ChevronDown className="size-[calc(var(--u)*14)] shrink-0 opacity-60" strokeWidth={2.4} />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={lang("UI_CAL_BROWSE_TYPES")}
        theme="calendar"
        background={sheetBg}
        height={height}
        header={
          <div className="flex items-center justify-between px-[calc(var(--u)*14)]" style={{ height: `calc(var(--u) * ${ACTIONS_H})` }}>
            <SheetAction label={lang("UI_CAL_BROWSE_SELECT_ALL")} disabled={count === types.length} onPress={() => setBrowse({ types: types.map((type) => type.id) })} color={t.accent} />
            <SheetAction label={lang("UI_CAL_BROWSE_CLEAR_TYPES")} disabled={count === 0} onPress={() => setBrowse({ types: [] })} color={t.accent} />
          </div>
        }
      >
        <div className="absolute inset-0" style={{ "--tf-hover": t.hover } as CSSProperties}>
          <VirtualList
            items={types}
            estimateSize={ROW_H}
            paddingStart={SHEET_TITLE_H + ACTIONS_H}
            paddingEnd={PAD_END}
            getItemKey={(type) => type.id}
            className="absolute inset-0 px-[calc(var(--u)*12)]"
            renderItem={(type) => {
              const on = selected.includes(type.id);
              return (
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(type.id)}
                  className="flex h-[calc(var(--u)*56)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*8)] text-left outline-none transition-colors duration-150 hover:bg-[var(--tf-hover)] active:opacity-70"
                >
                  <CategoryIcon category={type} size={32} />
                  <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*16)] font-medium" style={{ color: t.text }}>
                    {label(type)}
                  </span>
                  {on ? (
                    <CircleCheck className="size-[calc(var(--u)*20)] shrink-0" strokeWidth={2.2} style={{ color: t.accent }} />
                  ) : (
                    <span className="size-[calc(var(--u)*18)] shrink-0 rounded-full border-[calc(var(--u)*1.5)]" style={{ borderColor: t.faint }} />
                  )}
                </button>
              );
            }}
          />
        </div>
      </Sheet>
    </>
  );
}
