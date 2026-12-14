import { useEffect, useState, type Ref } from "react";
import { useAnimate } from "motion/react";
import type { Transition } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useSocialTheme } from "@/components/social/socialTheme";
import { CODE_LENGTH } from "@/components/social/auth/authErrors";

interface CodeBoxesProps {
  value: string;
  onChange: (value: string) => void;
  /** Six digits typed or pasted. */
  onComplete?: (code: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  /** Bumped on every wrong code: the row shakes. */
  shake?: number;
  inputRef?: Ref<HTMLInputElement>;
}

/** Six digit boxes over one real input (typing, backspace and paste behave natively); the next box to fill carries the focus ring. */
export default function CodeBoxes({ value, onChange, onComplete, invalid = false, disabled = false, shake = 0, inputRef }: CodeBoxesProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const anim = useAnim();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!shake || !scope.current) return;
    const { x, transition } = anim.setupShake.shake as { x: string[]; transition: Transition };
    void animate(scope.current, { x }, transition);
  }, [shake, animate, scope, anim]);

  const change = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, CODE_LENGTH);
    onChange(digits);
    if (digits.length === CODE_LENGTH && digits !== value) onComplete?.(digits);
  };

  const active = Math.min(value.length, CODE_LENGTH - 1);

  return (
    <div ref={scope} className="relative flex gap-[calc(var(--u)*8)]" style={{ opacity: disabled ? 0.5 : 1 }}>
      {Array.from({ length: CODE_LENGTH }, (_, i) => {
        const ring = invalid ? t.danger : focused && i === active ? t.accent : null;
        return (
          <span
            key={i}
            aria-hidden
            className="flex h-[calc(var(--u)*58)] min-w-0 flex-1 items-center justify-center rounded-[calc(var(--u)*14)] text-[calc(var(--u)*26)] font-semibold tabular-nums transition-[box-shadow] duration-150"
            style={{ background: t.input, color: t.text, boxShadow: ring ? `inset 0 0 0 calc(var(--u) * 2) ${ring}` : `inset 0 0 0 1px ${t.divider}` }}
          >
            {value[i] ?? ""}
          </span>
        );
      })}
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => change(e.target.value)}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
          if (pasted.length < CODE_LENGTH) return;
          e.preventDefault();
          change(pasted);
        }}
        onKeyDown={(e) => e.stopPropagation()}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label={lang("UI_SOCIAL_AUTH_CODE_LABEL")}
        aria-invalid={invalid}
        className="absolute inset-0 size-full cursor-text bg-transparent text-transparent caret-transparent opacity-0 outline-none disabled:cursor-default"
      />
    </div>
  );
}
