import type { LucideIcon } from "lucide-react";
import { ChevronDown } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useSettingsTheme } from "@/components/apps/settings/theme";

function usePillStyle() {
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  return { borderColor: dark ? "#1f2228" : "#e6e8eb" };
}

interface PillInputProps {
  icon: LucideIcon;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  inputMode?: "text" | "tel" | "email";
}

/** Rounded outline input row of the contact form (Figma 273:6432). */
export function PillInput({ icon: Icon, placeholder, value, onChange, inputMode = "text" }: PillInputProps) {
  const t = useSettingsTheme();
  const pill = usePillStyle();
  return (
    <label
      className="flex h-[calc(var(--u)*48)] w-full cursor-text items-center gap-[calc(var(--u)*8)] rounded-full border px-[calc(var(--u)*16)]"
      style={{ borderColor: pill.borderColor }}
    >
      <Icon className="w-[calc(var(--u)*20)] shrink-0" strokeWidth={1.8} style={{ color: t.muted }} />
      <input
        value={value}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*16)] leading-[calc(var(--u)*24)] outline-none placeholder:opacity-60"
        style={{ color: t.text }}
      />
    </label>
  );
}

interface PillSelectProps {
  icon: LucideIcon;
  label: string;
  /** Selected option label; empty shows the label dimmed. */
  value: string;
  onPress: () => void;
}

/** Rounded outline dropdown row (ringtone / message tone). */
export function PillSelect({ icon: Icon, label, value, onPress }: PillSelectProps) {
  const t = useSettingsTheme();
  const pill = usePillStyle();
  return (
    <button
      onClick={onPress}
      className="flex h-[calc(var(--u)*48)] w-full cursor-pointer items-center gap-[calc(var(--u)*8)] rounded-full border px-[calc(var(--u)*16)] transition duration-150 active:opacity-60"
      style={{ borderColor: pill.borderColor }}
    >
      <Icon className="w-[calc(var(--u)*20)] shrink-0" strokeWidth={1.8} style={{ color: t.muted }} />
      <span className="flex-1 truncate text-left text-[calc(var(--u)*16)] leading-[calc(var(--u)*24)]" style={{ color: t.muted }}>
        {label}
      </span>
      <span className="max-w-[40%] truncate text-[calc(var(--u)*15)]" style={{ color: t.text }}>
        {value}
      </span>
      <ChevronDown className="w-[calc(var(--u)*16)] shrink-0" strokeWidth={2} style={{ color: t.muted }} />
    </button>
  );
}

interface PillTextareaProps {
  icon: LucideIcon;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

/** Multi-line notes field in the same pill language. */
export function PillTextarea({ icon: Icon, placeholder, value, onChange }: PillTextareaProps) {
  const t = useSettingsTheme();
  const pill = usePillStyle();
  return (
    <label
      className="flex w-full cursor-text items-start gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*24)] border px-[calc(var(--u)*16)] py-[calc(var(--u)*12)]"
      style={{ borderColor: pill.borderColor }}
    >
      <Icon className="mt-[calc(var(--u)*2)] w-[calc(var(--u)*20)] shrink-0" strokeWidth={1.8} style={{ color: t.muted }} />
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="min-w-0 flex-1 resize-none bg-transparent text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] outline-none placeholder:opacity-60 [&::-webkit-scrollbar]:hidden"
        style={{ color: t.text }}
      />
    </label>
  );
}
