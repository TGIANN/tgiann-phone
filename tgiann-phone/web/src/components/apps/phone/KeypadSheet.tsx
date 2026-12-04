import { Delete, Phone } from "lucide-react";
import keypadSvg from "@/assets/phoneapp/keypad.svg?raw";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { keypadBackspace, keypadPress, setKeypadOpen } from "@/store/callsSlice";
import { useKeys } from "@/hooks/useKeys";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import SvgIcon from "@/components/SvgIcon";
import Sheet from "@/components/Sheet";
import { startCall } from "@/lib/call";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

/** Bottom dial sheet: digit grid, call button and backspace (Figma 273:4301). */
export default function KeypadSheet({ open }: { open: boolean }) {
  const dispatch = useAppDispatch();
  const t = useLang();
  const theme = useSettingsTheme();
  const value = useAppSelector((s) => s.calls.keypadValue);
  const isActive = useAppSelector((s) => s.phone.activeApp) === "phone";
  const hasValue = value.length > 0;

  const close = () => dispatch(setKeypadOpen(false));

  const dial = () => {
    if (!value) return;
    void startCall(value).then((ok) => {
      if (ok) dispatch(setKeypadOpen(false));
    });
  };

  // Physical keyboard dialing; Escape is owned by App.tsx (closes the sheet there)
  useKeys(
    {
      onDigit: (d) => dispatch(keypadPress(String(d))),
      keys: {
        "*": () => dispatch(keypadPress("*")),
        "#": () => dispatch(keypadPress("#")),
        Backspace: () => dispatch(keypadBackspace()),
        Enter: dial,
      },
    },
    isActive
  );

  return (
    // 440u instead of Figma's 398u: our bottom bar + home indicator need extra clearance under the Call row
    <Sheet
      open={open}
      onClose={close}
      height={440}
      zClass="z-10"
      scrim={0}
      className="flex flex-col items-center gap-[calc(var(--u)*16)] pt-[calc(var(--u)*16)] shadow-[0_calc(var(--u)*6)_calc(var(--u)*20)_rgba(37,99,235,0.25)]"
    >
      <button
        onClick={close}
        className="flex h-[calc(var(--u)*12)] w-[calc(var(--u)*80)] cursor-pointer items-center justify-center"
      >
        <span className="h-[calc(var(--u)*4)] w-[calc(var(--u)*32)] rounded-full bg-[#e6e8eb]" />
      </button>
      <div className="grid w-[calc(var(--u)*280)] grid-cols-3 gap-y-[calc(var(--u)*8)] justify-items-center">
        {KEYS.map((key) => (
          <button
            key={key}
            onClick={() => dispatch(keypadPress(key))}
            className="flex h-[calc(var(--u)*46)] w-[calc(var(--u)*72)] cursor-pointer items-center justify-center rounded-[calc(var(--u)*14)] text-[calc(var(--u)*28)] leading-[calc(var(--u)*34)] font-semibold transition duration-100 hover:opacity-60 active:scale-90"
            style={{ color: theme.text }}
          >
            {key}
          </button>
        ))}
      </div>
      <div className="flex w-[calc(var(--u)*334)] items-center justify-between pt-[calc(var(--u)*8)]">
        <button
          onClick={close}
          className="flex size-[calc(var(--u)*32)] cursor-pointer items-center justify-center transition duration-150 hover:opacity-60 active:scale-90"
          style={{ color: theme.text }}
        >
          <SvgIcon svg={keypadSvg} className="h-[calc(var(--u)*19)] w-[calc(var(--u)*15.5)]" />
        </button>
        <button
          onClick={dial}
          disabled={!hasValue}
          className="flex h-[calc(var(--u)*48)] w-[calc(var(--u)*140)] cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full bg-[#0089ff] text-white transition duration-150 hover:brightness-110 active:scale-96 disabled:cursor-default disabled:opacity-50 disabled:hover:brightness-100"
        >
          <Phone className="w-[calc(var(--u)*20)]" fill="currentColor" strokeWidth={0} />
          <span className="text-[calc(var(--u)*16)] leading-[calc(var(--u)*24)]">{t("UI_CALL")}</span>
        </button>
        <button
          onClick={() => dispatch(keypadBackspace())}
          disabled={!hasValue}
          className="flex size-[calc(var(--u)*32)] cursor-pointer items-center justify-center transition duration-150 hover:opacity-60 active:scale-90 disabled:cursor-default disabled:opacity-40"
          style={{ color: theme.text }}
        >
          <Delete className="w-[calc(var(--u)*24)]" strokeWidth={1.8} />
        </button>
      </div>
    </Sheet>
  );
}
