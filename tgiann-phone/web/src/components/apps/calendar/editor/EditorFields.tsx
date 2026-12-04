import type { CSSProperties, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Switch } from "@/components/apps/settings/parts";
import { cn } from "@/lib/utils";
import { useEditorTokens } from "./editorTokens";

const LABEL = "text-[calc(var(--u)*16)] leading-[1.35] font-medium";
const VALUE = "text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]";
const ROW = "-mx-[calc(var(--u)*8)] flex min-h-[calc(var(--u)*56)] w-[calc(100%+var(--u)*16)] items-center justify-between gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*10)] px-[calc(var(--u)*8)] text-left outline-none transition-colors duration-150";
const ROW_HOVER = "cursor-pointer hover:bg-[var(--ed-hover)] active:opacity-70";

export function FieldError({ text }: { text?: string }) {
  const tk = useEditorTokens();
  if (!text) return null;
  return (
    <p role="alert" className="pb-[calc(var(--u)*10)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: tk.danger }}>
      {text}
    </p>
  );
}

function Shell({ children, error, divider = true }: { children: ReactNode; error?: string; divider?: boolean }) {
  const tk = useEditorTokens();
  return (
    <div className="group relative">
      {children}
      <FieldError text={error} />
      {divider && (
        <span
          aria-hidden
          className="block h-px bg-[var(--ed-line)] transition-colors duration-150 group-focus-within:bg-[var(--ed-accent)]"
          style={{ "--ed-line": error ? tk.danger : tk.divider } as CSSProperties}
        />
      )}
    </div>
  );
}

export function ChevronChip() {
  const tk = useEditorTokens();
  return (
    <span className="flex h-[calc(var(--u)*18)] items-center justify-center rounded-full px-[calc(var(--u)*6)]" style={{ background: tk.chip, color: tk.chevron }}>
      <ChevronDown className="size-[calc(var(--u)*14)]" strokeWidth={2} />
    </span>
  );
}

interface PickerRowProps {
  label: string;
  value: ReactNode;
  /** Trailing glyph; a chevron chip when omitted. */
  icon?: ReactNode;
  onPress: () => void;
  error?: string;
  divider?: boolean;
}

export function PickerRow({ label, value, icon, onPress, error, divider }: PickerRowProps) {
  const tk = useEditorTokens();
  return (
    <Shell error={error} divider={divider}>
      <button type="button" data-field onClick={onPress} className={cn(ROW, ROW_HOVER)}>
        <span className={cn(LABEL, "shrink-0")} style={{ color: tk.text }}>
          {label}
        </span>
        <span className="flex min-w-0 items-center gap-[calc(var(--u)*8)]">
          <span className={cn(VALUE, "truncate text-right")} style={{ color: tk.muted }}>
            {value}
          </span>
          <span className="flex shrink-0 items-center" style={{ color: tk.icon }}>
            {icon ?? <ChevronChip />}
          </span>
        </span>
      </button>
    </Shell>
  );
}

interface InputRowProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  maxLength: number;
  icon?: ReactNode;
  error?: string;
  inputMode?: "text" | "url";
  /** Rendered under the input, above the error and divider. */
  children?: ReactNode;
}

export function InputRow({ label, value, onChange, placeholder, maxLength, icon, error, inputMode = "text", children }: InputRowProps) {
  const tk = useEditorTokens();
  return (
    <Shell error={error}>
      <label className={cn(ROW, "cursor-text")}>
        <span className={cn(LABEL, "shrink-0")} style={{ color: tk.text }}>
          {label}
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-[calc(var(--u)*8)]">
          <input
            data-field
            value={value}
            maxLength={maxLength}
            inputMode={inputMode}
            spellCheck={false}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={cn(VALUE, "min-w-0 flex-1 bg-transparent text-right outline-none placeholder:text-[var(--ed-muted)]")}
            style={{ color: tk.text }}
          />
          {icon && (
            <span className="flex shrink-0 items-center" style={{ color: tk.icon }}>
              {icon}
            </span>
          )}
        </span>
      </label>
      {children}
    </Shell>
  );
}

export function SwitchRow({ label, on, onToggle }: { label: string; on: boolean; onToggle: (on: boolean) => void }) {
  const tk = useEditorTokens();
  return (
    <Shell>
      <button type="button" role="switch" aria-checked={on} data-field onClick={() => onToggle(!on)} className={cn(ROW, ROW_HOVER)}>
        <span className={LABEL} style={{ color: tk.text }}>
          {label}
        </span>
        <Switch on={on} />
      </button>
    </Shell>
  );
}

interface TextAreaRowProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  maxLength: number;
  hint?: string;
  error?: string;
}

export function TextAreaRow({ label, value, onChange, placeholder, maxLength, hint, error }: TextAreaRowProps) {
  const tk = useEditorTokens();
  const near = value.length > maxLength * 0.8;
  return (
    <Shell error={error}>
      <label className="flex cursor-text flex-col gap-[calc(var(--u)*4)] pt-[calc(var(--u)*16)] pb-[calc(var(--u)*8)]">
        <span className="flex items-baseline justify-between gap-[calc(var(--u)*8)]">
          <span className={LABEL} style={{ color: tk.text }}>
            {label}
          </span>
          <span className="text-[calc(var(--u)*12)] tabular-nums" style={{ color: near ? tk.danger : tk.muted }}>
            {near ? `${value.length}/${maxLength}` : hint}
          </span>
        </span>
        <textarea
          data-field
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={cn(VALUE, "h-[calc(var(--u)*96)] w-full resize-none bg-transparent outline-none placeholder:text-[var(--ed-muted)] [&::-webkit-scrollbar]:hidden")}
          style={{ color: tk.text }}
        />
      </label>
    </Shell>
  );
}
