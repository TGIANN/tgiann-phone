import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateTheme {
  /** Circle behind the glyph. */
  chip: string;
  text: string;
  muted: string;
}

interface EmptyStateProps {
  icon: LucideIcon;
  theme: EmptyStateTheme;
  title?: string;
  desc?: ReactNode;
  action?: ReactNode;
  /** "lg": full-screen social placeholder with its own top padding. "md": list placeholder; the caller sets the top offset. */
  size?: "lg" | "md";
  className?: string;
  style?: CSSProperties;
}

const SIZES = {
  lg: {
    root: "px-[calc(var(--u)*36)] pt-[calc(var(--u)*60)] pb-[calc(var(--u)*30)]",
    chip: "mb-[calc(var(--u)*4)] size-[calc(var(--u)*64)]",
    glyph: "size-[calc(var(--u)*28)]",
    title: "text-[calc(var(--u)*19)] leading-[calc(var(--u)*24)] font-bold",
    desc: "text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)]",
  },
  md: {
    root: "px-[calc(var(--u)*30)]",
    chip: "size-[calc(var(--u)*56)]",
    glyph: "size-[calc(var(--u)*24)]",
    title: "text-[calc(var(--u)*16)] leading-none font-semibold",
    desc: "text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]",
  },
};

/** Centered glyph circle + title + hint for empty lists and placeholder screens. */
export default function EmptyState({ icon: Icon, theme, title, desc, action, size = "lg", className, style }: EmptyStateProps) {
  const s = SIZES[size];
  return (
    <div className={cn("flex flex-col items-center gap-[calc(var(--u)*10)] text-center", s.root, className)} style={style}>
      <span className={cn("flex items-center justify-center rounded-full", s.chip)} style={{ background: theme.chip, color: theme.muted }}>
        <Icon className={s.glyph} strokeWidth={1.8} />
      </span>
      {title && (
        <p className={s.title} style={{ color: theme.text }}>
          {title}
        </p>
      )}
      {desc && (
        <p className={s.desc} style={{ color: theme.muted }}>
          {desc}
        </p>
      )}
      {action}
    </div>
  );
}
