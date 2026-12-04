import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import { RadioMark } from "@/components/apps/settings/parts";
import CategoryIcon from "@/components/apps/calendar/CategoryIcon";
import type { CalendarCategory } from "@/types/calendar";
import { editorVars, useEditorTokens } from "./editorTokens";

export interface EditorOption {
  id: string;
  label: string;
  category?: CalendarCategory;
}

interface OptionSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  options: EditorOption[];
  value: string;
  onSelect: (id: string) => void;
}

const ROW_H = 56;
const MAX_H = 560;
const PAD_END = 24;

/** Radio list sheet (categories, event types, reminders); a click picks and closes. */
export default function OptionSheet({ open, onClose, title, options, value, onSelect }: OptionSheetProps) {
  const tk = useEditorTokens();
  const height = Math.min(MAX_H, SHEET_TITLE_H + options.length * ROW_H + PAD_END);

  return (
    <Sheet open={open} onClose={onClose} title={title} theme="calendar" background={tk.sheet} height={height}>
      <div className="absolute inset-0" style={editorVars(tk)}>
        <VirtualList
          items={options}
          estimateSize={ROW_H}
          paddingStart={SHEET_TITLE_H}
          paddingEnd={PAD_END}
          getItemKey={(option) => option.id}
          className="absolute inset-0 px-[calc(var(--u)*12)]"
          renderItem={(option) => {
            const selected = option.id === value;
            return (
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelect(option.id)}
                className="flex h-[calc(var(--u)*56)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*8)] text-left outline-none transition-colors duration-150 hover:bg-[var(--ed-hover)] active:opacity-70"
              >
                {option.category && <CategoryIcon category={option.category} size={32} />}
                <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*16)] font-medium" style={{ color: tk.text }}>
                  {option.label}
                </span>
                <RadioMark selected={selected} />
              </button>
            );
          }}
        />
      </div>
    </Sheet>
  );
}
