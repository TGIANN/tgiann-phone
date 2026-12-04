import { useState } from "react";
import { useKeys } from "@/hooks/useKeys";
import Keypad, { type KeypadGlassBox } from "@/components/Keypad";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { cancelPin, pinSuccess } from "@/store/phoneSlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";

const PIN_LENGTH = 4;
const KEYPAD: KeypadGlassBox = { x: 47, y: 323, w: 296 };

export default function PinScreen() {
  const dispatch = useAppDispatch();
  const pin = useAppSelector((s) => s.phone.pin);
  const t = useLang();
  const [entry, setEntry] = useState("");
  const [wrong, setWrong] = useState(false);

  const onDigit = (digit: number) => {
    if (wrong || entry.length >= PIN_LENGTH) return;
    const next = entry + String(digit);
    setEntry(next);
    if (next.length < PIN_LENGTH) return;
    setTimeout(() => {
      if (!pin || next === pin) {
        dispatch(pinSuccess());
      } else {
        setWrong(true);
        setTimeout(() => {
          setWrong(false);
          setEntry("");
        }, 400);
      }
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
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-x-0 top-[calc(var(--u)*183)] flex flex-col items-center gap-[calc(var(--u)*12)]">
        <div className="flex w-[calc(var(--u)*160)] flex-col gap-[calc(var(--u)*8)] text-center text-white">
          <p className="text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-semibold">
            {t("UI_ENTER_PASSCODE")}
          </p>
          <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium">
            {t("UI_PASSCODE_SUBTITLE")}
          </p>
        </div>
        <div className="flex gap-[calc(var(--u)*14.6)]">
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <div
              key={i}
              className={cn(
                "size-[calc(var(--u)*10)] rounded-full border-[calc(var(--u)*1.5)] transition-colors duration-150",
                wrong ? "border-ph-danger" : "border-white",
                i < entry.length && (wrong ? "bg-ph-danger" : "bg-white")
              )}
            />
          ))}
        </div>
      </div>

      <div
        className="absolute"
        style={{ left: `calc(var(--u) * ${KEYPAD.x})`, top: `calc(var(--u) * ${KEYPAD.y})`, width: `calc(var(--u) * ${KEYPAD.w})` }}
      >
        <Keypad onDigit={onDigit} glassBox={KEYPAD} />
      </div>

      <div className="absolute inset-x-[calc(var(--u)*24)] top-[calc(var(--u)*775)] flex items-center justify-between text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium text-white">
        <button className="cursor-pointer transition-opacity duration-150 hover:opacity-70 active:opacity-50">
          {t("UI_EMERGENCY")}
        </button>
        <button
          onClick={() => (entry.length ? setEntry("") : dispatch(cancelPin()))}
          className="cursor-pointer transition-opacity duration-150 hover:opacity-70 active:opacity-50"
        >
          {t("UI_CANCEL")}
        </button>
      </div>
    </div>
  );
}
