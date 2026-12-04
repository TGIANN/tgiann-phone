import type { CSSProperties } from "react";
import { motion, type Transition } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useSlidingThumb } from "@/hooks/useSlidingThumb";
import { cn } from "@/lib/utils";

export interface SegmentedTheme {
  /** Pill track; unused by "underline". */
  track: string;
  /** Sliding fill (pill) or bar (underline). */
  thumb: string;
  text: string;
  activeText: string;
  /** Idle segment colour on hover; without it every segment dims on hover. */
  hoverText?: string;
  /** Hairline under the "underline" variant. */
  divider?: string;
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

interface SegmentedProps<T extends string> {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  theme: SegmentedTheme;
  /** "pill": equal segments in a track with a sliding fill. "underline": tab labels with a sliding accent bar. */
  variant?: "pill" | "underline";
  /** Pill scale: "md" 36u / 14u text, "sm" 34u / 13u, "xs" 34u / 12u with icons. */
  size?: "md" | "sm" | "xs";
  /** Thumb spring; defaults to the social thumb. */
  transition?: Transition;
  className?: string;
}

const PILL = {
  md: { root: "h-[calc(var(--u)*36)]", button: "text-[calc(var(--u)*14)] font-semibold", label: "px-[calc(var(--u)*8)]" },
  sm: { root: "h-[calc(var(--u)*34)]", button: "text-[calc(var(--u)*13)] leading-none font-semibold", label: "px-[calc(var(--u)*8)]" },
  xs: { root: "h-[calc(var(--u)*34)]", button: "gap-[calc(var(--u)*4)] px-[calc(var(--u)*6)] leading-none whitespace-nowrap", label: "text-[calc(var(--u)*12)] font-medium" },
};

/** Segmented selection with one always-mounted thumb that slides to the selected option (transform only). The pill thumb is placed by index, no DOM reads. */
export default function Segmented<T extends string>({ value, options, onChange, theme, variant = "pill", size = "md", transition, className }: SegmentedProps<T>) {
  const anim = useAnim();
  const underline = variant === "underline";
  const { register, rect } = useSlidingThumb<T>(underline ? value : null, underline ? `segmented:${options.map((option) => `${option.value}:${option.label}`).join("|")}` : "");
  const pill = PILL[size];
  const index = options.findIndex((option) => option.value === value);

  return (
    <div
      role="tablist"
      className={cn("relative flex items-center", underline ? "h-[calc(var(--u)*46)] gap-[calc(var(--u)*14)] px-[calc(var(--u)*12)]" : cn("rounded-full p-[calc(var(--u)*3)]", pill.root), className)}
      style={underline ? { borderBottom: `1px solid ${theme.divider}` } : { background: theme.track }}
    >
      {underline && rect && (
        <motion.span
          aria-hidden
          className="absolute bottom-[-1px] left-0 rounded-full"
          style={{ height: "calc(var(--u) * 3)", background: theme.thumb }}
          initial={false}
          animate={{ x: rect.x, width: rect.width }}
          transition={transition ?? anim.socialThumb.transition}
        />
      )}
      {!underline && index >= 0 && (
        <motion.span
          aria-hidden
          className="absolute inset-y-[calc(var(--u)*3)] left-[calc(var(--u)*3)] rounded-full"
          style={{ width: `calc((100% - var(--u) * 6) / ${options.length})`, background: theme.thumb }}
          initial={false}
          animate={{ x: `${index * 100}%` }}
          transition={transition ?? anim.socialThumb.transition}
        />
      )}
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            ref={register(option.value)}
            type="button"
            role="tab"
            aria-selected={active}
            title={Icon ? option.label : undefined}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative flex h-full min-w-0 cursor-pointer items-center justify-center text-[var(--seg-color)] transition-colors duration-200",
              theme.hoverText ? !active && "hover:text-[var(--seg-hover)]" : "hover:opacity-80",
              underline ? "px-[calc(var(--u)*4)] text-[calc(var(--u)*17)] font-semibold" : cn("flex-1 rounded-full", pill.button)
            )}
            style={{ "--seg-color": active ? theme.activeText : theme.text, "--seg-hover": theme.hoverText } as CSSProperties}
          >
            {Icon && <Icon className="size-[calc(var(--u)*13)] shrink-0" strokeWidth={2.2} />}
            <span className={cn("truncate", underline ? "px-[calc(var(--u)*8)]" : pill.label)}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
