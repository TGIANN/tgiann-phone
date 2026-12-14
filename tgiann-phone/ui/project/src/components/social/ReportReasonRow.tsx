import { forwardRef, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { useSocialTheme } from "@/components/social/socialTheme";

interface ReportReasonRowProps {
  label: string;
  selected: boolean;
  onSelect: () => void;
}

/** Radio row of the report sheet: the whole row picks, the check circle sits on the right in the accent. */
const ReportReasonRow = forwardRef<HTMLButtonElement, ReportReasonRowProps>(function ReportReasonRow({ label, selected, onSelect }, ref) {
  const t = useSocialTheme();
  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className="-mx-[calc(var(--u)*10)] flex h-[calc(var(--u)*44)] cursor-pointer items-center justify-between rounded-[calc(var(--u)*10)] px-[calc(var(--u)*10)] text-left transition-[color,background-color,transform,translate,scale,rotate] duration-150 outline-none hover:bg-[var(--social-hover)] active:scale-99"
      style={{ "--social-hover": t.hover } as CSSProperties}
    >
      <span className="truncate text-[calc(var(--u)*17)] leading-[calc(var(--u)*24)]" style={{ color: t.text, fontWeight: selected ? 600 : 400 }}>
        {label}
      </span>
      <span
        className="flex size-[calc(var(--u)*23)] shrink-0 items-center justify-center rounded-full transition-colors duration-150"
        style={selected ? { background: t.accent, color: "#ffffff" } : { boxShadow: `inset 0 0 0 calc(var(--u) * 1.5) ${t.muted}` }}
      >
        {selected && <Check className="size-[calc(var(--u)*14)]" strokeWidth={3} />}
      </span>
    </button>
  );
});

export default ReportReasonRow;
