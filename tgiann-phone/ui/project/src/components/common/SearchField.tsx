import type { CSSProperties, Ref } from "react";
import { Search, X } from "lucide-react";
import IconButton from "@/components/common/IconButton";
import { cn } from "@/lib/utils";

export interface SearchFieldTheme {
  bg: string;
  text: string;
  /** Glyph colour. */
  muted: string;
  /** Placeholder colour; without it the placeholder is the input colour at reduced opacity. */
  placeholder?: string;
  /** Border colour while focused; without it the field has no border. */
  focus?: string;
  /** "chip": small filled clear button. "icon": bare glyph button. */
  clear: "chip" | "icon";
  /** Fill of the "chip" clear button. */
  clearBg?: string;
}

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  theme: SearchFieldTheme;
  /** Tooltip + accessible name of the clear button. */
  clearLabel: string;
  inputRef?: Ref<HTMLInputElement>;
  onSubmit?: () => void;
  autoFocus?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Rounded search pill: glyph, input, clear button once there is text. */
export default function SearchField({ value, onChange, placeholder, theme, clearLabel, inputRef, onSubmit, autoFocus, className, style }: SearchFieldProps) {
  const chip = theme.clear === "chip";
  return (
    <label
      className={cn(
        "flex h-[calc(var(--u)*40)] items-center gap-[calc(var(--u)*8)] rounded-full pl-[calc(var(--u)*14)]",
        chip ? "pr-[calc(var(--u)*14)]" : "pr-[calc(var(--u)*4)]",
        theme.focus && "border border-transparent transition-colors duration-150 focus-within:border-[var(--search-focus)]",
        className
      )}
      style={{ background: theme.bg, color: theme.muted, "--search-focus": theme.focus, "--search-ph": theme.placeholder, ...style } as CSSProperties}
    >
      <Search className={chip ? "size-[calc(var(--u)*16)] shrink-0" : "size-[calc(var(--u)*18)] shrink-0"} strokeWidth={2.2} />
      <input
        ref={inputRef}
        value={value}
        autoFocus={autoFocus}
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSubmit?.();
          e.stopPropagation();
        }}
        placeholder={placeholder}
        className={cn("min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] outline-none", theme.placeholder ? "placeholder:text-[var(--search-ph)]" : "placeholder:opacity-80")}
        style={{ color: theme.text }}
      />
      {value &&
        (chip ? (
          <IconButton label={clearLabel} size={22} bg={theme.clearBg ?? "rgba(255,255,255,0.1)"} color={theme.text} onClick={() => onChange("")}>
            <X className="size-[calc(var(--u)*12)]" strokeWidth={2.6} />
          </IconButton>
        ) : (
          <IconButton label={clearLabel} size={30} onClick={() => onChange("")} style={{ color: theme.muted }}>
            <X className="size-[calc(var(--u)*16)]" strokeWidth={2.4} />
          </IconButton>
        ))}
    </label>
  );
}
