import { useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { useKeys } from "@/hooks/useKeys";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import Keypad from "@/components/Keypad";

const PIN_LENGTH = 4;

interface PinVerifyProps {
  message: string;
  /** Called with the verified pin (matches the stored one). */
  onSuccess: (pin: string) => void;
  onCancel: () => void;
}

/** Current-pin confirmation view (TGI Face removal, pin change/remove...). */
export default function PinVerify({ message, onSuccess, onCancel }: PinVerifyProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const pin = useAppSelector((s) => s.phone.pin);
  const [entry, setEntry] = useState("");
  const [wrong, setWrong] = useState(false);

  const onDigit = (digit: number) => {
    if (wrong || entry.length >= PIN_LENGTH) return;
    const next = entry + String(digit);
    setEntry(next);
    if (next.length < PIN_LENGTH) return;
    setTimeout(() => {
      if (pin !== null && next !== pin) {
        setWrong(true);
        setTimeout(() => {
          setWrong(false);
          setEntry("");
        }, 500);
        return;
      }
      setEntry("");
      onSuccess(next);
    }, 150);
  };

  useKeys({
    onDigit,
    keys: {
      Backspace: () => {
        if (!wrong && entry.length < PIN_LENGTH) setEntry(entry.slice(0, -1));
      },
    },
  });

  return (
    <div className="flex flex-col items-center gap-[calc(var(--u)*20)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)] pt-[calc(var(--u)*30)]">
      <p
        className="px-[calc(var(--u)*24)] text-center text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]"
        style={{ color: wrong ? "#ff453a" : t.muted }}
      >
        {wrong ? lang("UI_SET_PIN_MISMATCH") : message}
      </p>
      <div className="flex gap-[calc(var(--u)*14)]">
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span
            key={i}
            className="size-[calc(var(--u)*14)] rounded-full transition-colors duration-150"
            style={{ background: wrong ? "#ff3b30" : i < entry.length ? "#0089ff" : t.divider }}
          />
        ))}
      </div>
      <Keypad onDigit={onDigit} small />
      <button
        onClick={onCancel}
        className="cursor-pointer text-[calc(var(--u)*14)] font-medium transition-opacity duration-150 hover:opacity-70 active:opacity-50"
        style={{ color: t.muted }}
      >
        {lang("UI_CANCEL")}
      </button>
    </div>
  );
}
