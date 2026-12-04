import { cn } from "@/lib/utils";
import { useEditorTokens } from "./editorTokens";

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="animate-spin rounded-full border-[calc(var(--u)*2)]"
      style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})`, borderColor: "rgba(255,255,255,0.35)", borderTopColor: "#ffffff" }}
    />
  );
}

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  busy?: boolean;
  className?: string;
}

/** Full-width blue pill (Figma 249:1887). */
export function PrimaryButton({ label, onPress, busy, className }: PrimaryButtonProps) {
  const tk = useEditorTokens();
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={busy}
      aria-busy={busy}
      className={cn(
        "flex h-[calc(var(--u)*52)] w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*10)] rounded-full text-[calc(var(--u)*16)] leading-[calc(var(--u)*24)] font-medium outline-none transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default disabled:opacity-60",
        className
      )}
      style={{ background: tk.accent, color: "#ffffff" }}
    >
      {busy && <Spinner />}
      {label}
    </button>
  );
}

interface ChipGridProps {
  label: string;
  items: number[];
  value: number;
  format: (n: number) => string;
  onPick: (n: number) => void;
  onWheel: (e: React.WheelEvent) => void;
}

/** Six-column chip grid; the wheel steps the value, a click picks it. */
export function ChipGrid({ label, items, value, format, onPick, onWheel }: ChipGridProps) {
  const tk = useEditorTokens();
  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)]" onWheel={onWheel}>
      <span className="text-[calc(var(--u)*13)] font-semibold uppercase" style={{ color: tk.muted }}>
        {label}
      </span>
      <div className="grid grid-cols-6 gap-[calc(var(--u)*6)]">
        {items.map((n) => {
          const selected = n === value;
          return (
            <button
              key={n}
              type="button"
              aria-pressed={selected}
              onClick={() => onPick(n)}
              className={cn(
                "h-[calc(var(--u)*36)] cursor-pointer rounded-full text-[calc(var(--u)*15)] font-medium tabular-nums outline-none transition duration-150 active:scale-94",
                !selected && "hover:opacity-80"
              )}
              style={{ background: selected ? tk.accent : tk.field, color: selected ? "#ffffff" : tk.text }}
            >
              {format(n)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
