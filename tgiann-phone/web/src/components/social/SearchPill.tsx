import type { Ref } from "react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import SearchField from "@/components/common/SearchField";

interface SearchPillProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  inputRef?: Ref<HTMLInputElement>;
  onSubmit?: () => void;
  className?: string;
}

/** Social skin of the shared search field. */
export default function SearchPill({ value, onChange, placeholder, inputRef, onSubmit, className }: SearchPillProps) {
  const t = useSocialTheme();
  const lang = useLang();
  return (
    <SearchField
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      inputRef={inputRef}
      onSubmit={onSubmit}
      className={className}
      clearLabel={lang("UI_CANCEL")}
      theme={{ bg: t.input, text: t.text, muted: t.muted, clear: "icon" }}
    />
  );
}
