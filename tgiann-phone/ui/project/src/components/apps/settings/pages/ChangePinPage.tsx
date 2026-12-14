import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch } from "@/app/hooks";
import { setPin } from "@/store/phoneSlice";
import { popSettingsPage } from "@/store/settingsAppSlice";
import { useKeys } from "@/hooks/useKeys";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import Keypad from "@/components/Keypad";
import { cn } from "@/lib/utils";

export default function ChangePinPage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const [entry, setEntry] = useState("");
  const [firstPin, setFirstPin] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const onDigit = (digit: number) => {
    if (entry.length >= 4) return;
    setError(false);
    const next = entry + String(digit);
    setEntry(next);
    if (next.length < 4) return;

    if (firstPin === null) {
      setFirstPin(next);
      setEntry("");
      return;
    }
    if (next !== firstPin) {
      setError(true);
      setFirstPin(null);
      setEntry("");
      return;
    }
    dispatch(setPin(next));
    fetchNui("updateSettings", { pin: next }).catch(() => {});
    dispatch(popSettingsPage());
  };

  useKeys({ onDigit }, true);

  return (
    <div className="flex flex-col items-center gap-[calc(var(--u)*24)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <p
        className="text-[calc(var(--u)*14)] font-medium"
        style={{ color: error ? "#ff3b30" : t.muted }}
      >
        {error
          ? lang("UI_SET_PIN_MISMATCH")
          : firstPin === null
            ? lang("UI_SET_PIN_ENTER_NEW")
            : lang("UI_SET_PIN_CONFIRM")}
      </p>
      <div className="flex gap-[calc(var(--u)*14)]">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn("size-[calc(var(--u)*14)] rounded-full transition-colors duration-150")}
            style={{ background: i < entry.length ? "#0089ff" : t.divider }}
          />
        ))}
      </div>
      <Keypad onDigit={onDigit} small />
    </div>
  );
}
