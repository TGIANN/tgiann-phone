import { useState } from "react";
import { faDollarSign } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { formatMoney } from "@/lib/money";
import { FaIcon } from "@/components/ui/FaIcon";
import Sheet from "@/components/Sheet";
import { useSettingsTheme } from "@/components/apps/settings/theme";

const QUICK = [10, 50, 100, 500];
const MAX_DIGITS = 9;
const NOTE_MAX = 60;

interface MoneySheetProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (mode: "send" | "request", amount: number, note: string) => Promise<boolean>;
}

/** Cash card composer (in-chat money): type or tap an amount, add a note, then Request or Send. */
export default function MoneySheet({ open, onClose, onSubmit }: MoneySheetProps) {
  const lang = useLang();
  const t = useSettingsTheme();
  const [digits, setDigits] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"send" | "request" | null>(null);
  const amount = Number(digits || 0);

  const close = () => {
    setDigits("");
    setNote("");
    onClose();
  };

  const submit = async (mode: "send" | "request") => {
    if (amount < 1 || busy) return;
    setBusy(mode);
    const ok = await onSubmit(mode, amount, note.trim());
    setBusy(null);
    if (ok) close();
  };

  return (
    <Sheet open={open} onClose={close} title={lang("UI_MONEY_TITLE")}>
      <div className="flex flex-col items-center gap-[calc(var(--u)*16)] px-[calc(var(--u)*20)] pb-[calc(var(--u)*34)] pt-[calc(var(--u)*6)]">
        <span className="flex size-[calc(var(--u)*44)] items-center justify-center rounded-full bg-[#34c759]">
          <FaIcon icon={faDollarSign} className="size-[calc(var(--u)*20)]" style={{ color: "#ffffff" }} />
        </span>
        <label className="flex w-full cursor-text items-baseline justify-center gap-[calc(var(--u)*2)]" style={{ color: t.text }}>
          <span className="text-[calc(var(--u)*30)] font-semibold" style={{ color: amount > 0 ? t.text : t.muted }}>
            $
          </span>
          <input
            value={digits}
            inputMode="numeric"
            placeholder="0"
            onChange={(e) => setDigits(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, MAX_DIGITS))}
            onKeyDown={(e) => e.key === "Enter" && void submit("send")}
            className="w-[calc(var(--u)*220)] bg-transparent text-center text-[calc(var(--u)*52)] leading-[calc(var(--u)*60)] font-bold tabular-nums outline-none placeholder:text-[inherit] placeholder:opacity-30"
            style={{ color: t.text }}
          />
        </label>
        <div className="grid w-full grid-cols-4 gap-[calc(var(--u)*8)]">
          {QUICK.map((step) => (
            <button
              key={step}
              type="button"
              onClick={() => setDigits(String(Math.min(10 ** MAX_DIGITS - 1, amount + step)))}
              className="h-[calc(var(--u)*36)] cursor-pointer rounded-full text-[calc(var(--u)*14)] font-semibold tabular-nums transition duration-150 hover:opacity-80 active:scale-95"
              style={{ background: t.card, color: t.text }}
            >
              +{formatMoney(step)}
            </button>
          ))}
        </div>
        <input
          value={note}
          maxLength={NOTE_MAX}
          placeholder={lang("UI_MONEY_NOTE")}
          onChange={(e) => setNote(e.target.value)}
          className="h-[calc(var(--u)*44)] w-full rounded-[calc(var(--u)*12)] px-[calc(var(--u)*14)] text-[calc(var(--u)*15)] outline-none"
          style={{ background: t.card, color: t.text }}
        />
        <div className="grid w-full grid-cols-2 gap-[calc(var(--u)*10)]">
          <button
            type="button"
            disabled={amount < 1 || busy !== null}
            onClick={() => void submit("request")}
            className="h-[calc(var(--u)*48)] cursor-pointer rounded-full text-[calc(var(--u)*16)] font-semibold transition duration-150 hover:opacity-85 active:scale-97 disabled:cursor-default disabled:opacity-40"
            style={{ background: t.card, color: t.text }}
          >
            {lang(busy === "request" ? "UI_MONEY_SENDING" : "UI_MONEY_REQUEST")}
          </button>
          <button
            type="button"
            disabled={amount < 1 || busy !== null}
            onClick={() => void submit("send")}
            className="h-[calc(var(--u)*48)] cursor-pointer rounded-full bg-[#34c759] text-[calc(var(--u)*16)] font-semibold text-white transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default disabled:opacity-40"
          >
            {lang(busy === "send" ? "UI_MONEY_SENDING" : "UI_MONEY_SEND")}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
