import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import Avatar from "@/components/Avatar";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import FieldRow from "@/components/apps/mail/compose/FieldRow";
import { useAddressSuggestions } from "@/components/apps/mail/compose/useAddressSuggestions";

interface ToFieldProps {
  value: string;
  onChange: (value: string) => void;
  autoFocus: boolean;
}

/** Recipient input; contacts with an email and recent correspondents drop down while typing (mouse or arrow keys + Enter). */
export default function ToField({ value, onChange, autoFocus }: ToFieldProps) {
  const t = useMailTheme();
  const lang = useLang();
  const anim = useAnim();
  const [focused, setFocused] = useState(false);
  const [cursor, setCursor] = useState(0);
  const suggestions = useAddressSuggestions(value);
  const open = focused && suggestions.length > 0;
  const index = Math.min(cursor, suggestions.length - 1);

  const pick = (address: string) => {
    onChange(address);
    setCursor(0);
  };

  return (
    <div className="relative">
      <FieldRow label={lang("UI_MAIL_TO_LABEL")} htmlFor="mail-to">
        <input
          id="mail-to"
          value={value}
          autoFocus={autoFocus}
          spellCheck={false}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls="mail-to-suggestions"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            onChange(e.target.value.replace(/\s/g, "").toLowerCase());
            setCursor(0);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (!open) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setCursor((index + (e.key === "ArrowDown" ? 1 : -1) + suggestions.length) % suggestions.length);
            } else if (e.key === "Enter" || e.key === "Tab") {
              e.preventDefault();
              pick(suggestions[index].address);
            } else if (e.key === "Escape") {
              setFocused(false);
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] outline-none"
          style={{ color: t.text }}
        />
      </FieldRow>
      <AnimatePresence>
        {open && (
          <motion.ul
            key="suggest"
            id="mail-to-suggestions"
            role="listbox"
            {...anim.mailSuggest}
            className="absolute inset-x-[calc(var(--u)*12)] top-full z-30 mt-[calc(var(--u)*4)] overflow-hidden rounded-[calc(var(--u)*14)] p-[calc(var(--u)*4)]"
            style={{ background: t.popover, boxShadow: t.popoverShadow, transformOrigin: "50% 0%" }}
          >
            {suggestions.map((s, i) => (
              <li key={s.address} role="option" aria-selected={i === index}>
                <button
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => pick(s.address)}
                  onPointerEnter={() => setCursor(i)}
                  className={cn("flex h-[calc(var(--u)*52)] w-full cursor-pointer items-center gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*10)] px-[calc(var(--u)*10)] text-left outline-none transition-colors duration-100", i === index && "bg-[var(--mail-hover)]")}
                  style={{ "--mail-hover": t.hover } as CSSProperties}
                >
                  <Avatar src={s.avatarUrl} name={s.name} initialSize={13} className="size-[calc(var(--u)*32)] shrink-0" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
                      {s.name}
                    </span>
                    <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
                      {s.address}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
