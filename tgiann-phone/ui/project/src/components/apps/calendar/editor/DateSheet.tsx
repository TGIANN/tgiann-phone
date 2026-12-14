import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import IconButton from "@/components/common/IconButton";
import { monthCells, useToday, weekdayLetters } from "@/components/home/widgets/calendarModel";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { addMonths, formatMonthYear, startOfDay, startOfMonth, useEditorLocale } from "./editorUtils";
import { editorVars, useEditorTokens } from "./editorTokens";

interface DateSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Selected day (local midnight ms). */
  value: number;
  min?: number;
  max?: number;
  onSelect: (day: number) => void;
}

const WHEEL_GAP_MS = 220;

/** Month grid date picker: arrows, mouse wheel or Today to change month, a click picks and closes. */
export default function DateSheet({ open, onClose, title, value, min, max, onSelect }: DateSheetProps) {
  const lang = useLang();
  const tk = useEditorTokens();
  const loc = useEditorLocale();
  const todayMs = startOfDay(useToday().getTime());
  const [cursor, setCursor] = useState(() => startOfMonth(value));
  const [shownOpen, setShownOpen] = useState(open);
  const [dir, setDir] = useState<1 | -1>(1);
  const wheelAt = useRef(0);
  const anim = useAnim();

  if (open !== shownOpen) {
    setShownOpen(open);
    if (open) setCursor(startOfMonth(value));
  }

  const month = new Date(cursor);
  const cells = monthCells(month, loc.weekStart);
  while (cells.length < 42) cells.push(null);
  const canPrev = min === undefined || addMonths(cursor, -1) >= startOfMonth(min);
  const canNext = max === undefined || addMonths(cursor, 1) <= max;

  const step = (to: 1 | -1) => {
    if ((to === -1 && !canPrev) || (to === 1 && !canNext)) return;
    setDir(to);
    setCursor(addMonths(cursor, to));
  };

  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) < 1 || e.timeStamp - wheelAt.current < WHEEL_GAP_MS) return;
    wheelAt.current = e.timeStamp;
    step(e.deltaY > 0 ? 1 : -1);
  };

  return (
    <Sheet open={open} onClose={onClose} title={title} theme="calendar" background={tk.sheet}>
      <div className="flex flex-col px-[calc(var(--u)*16)] pb-[calc(var(--u)*28)]" style={{ ...editorVars(tk), paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
        <div className="flex h-[calc(var(--u)*44)] items-center justify-between">
          <span className="text-[calc(var(--u)*17)] font-semibold capitalize" style={{ color: tk.text }}>
            {formatMonthYear(cursor, loc)}
          </span>
          <div className="flex items-center gap-[calc(var(--u)*6)]">
            <button
              type="button"
              onClick={() => {
                setDir(todayMs < cursor ? -1 : 1);
                setCursor(startOfMonth(todayMs));
                if ((min === undefined || todayMs >= min) && (max === undefined || todayMs <= max)) onSelect(todayMs);
              }}
              className="h-[calc(var(--u)*32)] cursor-pointer rounded-full px-[calc(var(--u)*12)] text-[calc(var(--u)*14)] font-medium outline-none transition duration-150 hover:opacity-80 active:scale-96"
              style={{ background: tk.field, color: tk.accent }}
            >
              {lang("UI_CAL_ED_TODAY")}
            </button>
            <IconButton label={lang("UI_CAL_ED_PREV_MONTH")} size={32} bg={tk.field} color={tk.text} disabled={!canPrev} onClick={() => step(-1)}>
              <ChevronLeft className="size-[calc(var(--u)*18)]" strokeWidth={2.2} />
            </IconButton>
            <IconButton label={lang("UI_CAL_ED_NEXT_MONTH")} size={32} bg={tk.field} color={tk.text} disabled={!canNext} onClick={() => step(1)}>
              <ChevronRight className="size-[calc(var(--u)*18)]" strokeWidth={2.2} />
            </IconButton>
          </div>
        </div>
        <div className="grid grid-cols-7 pt-[calc(var(--u)*8)]">
          {weekdayLetters(loc).map((letter, i) => (
            <span key={i} className="flex h-[calc(var(--u)*28)] items-center justify-center text-[calc(var(--u)*12)] font-semibold uppercase" style={{ color: tk.muted }}>
              {letter}
            </span>
          ))}
        </div>
        <div className="relative h-[calc(var(--u)*264)] overflow-hidden" onWheel={onWheel}>
          <AnimatePresence initial={false} custom={dir}>
            <motion.div key={cursor} custom={dir} {...anim.calMonthPage} className="absolute inset-0 grid grid-cols-7">
              {cells.map((day, i) => {
                if (day === null) return <span key={i} className="h-[calc(var(--u)*44)]" />;
                const ms = new Date(month.getFullYear(), month.getMonth(), day).getTime();
                const selected = ms === value;
                const disabled = (min !== undefined && ms < min) || (max !== undefined && ms > max);
                const today = ms === todayMs;
                return (
                  <span key={i} className="flex h-[calc(var(--u)*44)] items-center justify-center">
                    <button
                      type="button"
                      disabled={disabled}
                      aria-pressed={selected}
                      onClick={() => onSelect(ms)}
                      className={cn(
                        "flex size-[calc(var(--u)*40)] cursor-pointer items-center justify-center rounded-full text-[calc(var(--u)*16)] tabular-nums outline-none transition duration-150 active:scale-92 disabled:cursor-default disabled:opacity-30",
                        !selected && "hover:bg-[var(--ed-hover)]",
                        (selected || today) && "font-semibold"
                      )}
                      style={{ background: selected ? tk.accent : undefined, color: selected ? "#ffffff" : today ? tk.accent : tk.text }}
                    >
                      {day}
                    </button>
                  </span>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </Sheet>
  );
}
