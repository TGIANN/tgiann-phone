import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HexColorPicker } from "react-colorful";
import { useDebouncer } from "@tanstack/react-pacer/debouncer";
import { Check, RotateCcw } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { applyBankDelta } from "@/store/bankSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { BankSection } from "@/components/apps/bank/fields";
import { BANK } from "@/components/apps/bank/bankIcons";
import { bankApi } from "@/components/apps/bank/bankApi";
import { useBankToast } from "@/components/apps/bank/useBank";
import type { BankAccount } from "@/types/bank";

const PRESETS = ["#36FF9F", "#2F69FF", "#E52323", "#F5A623", "#A855F7", "#EC4899", "#14B8A6", "#F5F5F5", "#3A3A3A"];
const DARK_CHECK = new Set(["#F5F5F5", "#36FF9F"]);

/** Card color of a player account: preset dots apply on tap, the rainbow dot unfolds a picker that previews live and saves when the color settles. */
export default function CardColorSection({ account, bare = false }: { account: BankAccount; bare?: boolean }) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const toast = useBankToast();
  const current = (account.cardColor || "").toUpperCase();
  const isCustom = current !== "" && !PRESETS.includes(current);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [picked, setPicked] = useState(current || BANK.green.toUpperCase());

  const save = async (color: string) => {
    const res = await bankApi.setCardColor(account.iban, color);
    if (!res?.ok) toast(res);
    else if (__PHONE_MOCK__) dispatch(applyBankDelta({ type: "accountColor", iban: account.iban, cardColor: color }));
  };
  // picker drags fire dozens of changes, the save goes out once the color stops moving
  const saver = useDebouncer((color: string) => void save(color), { wait: 400 });

  const preview = (color: string) => {
    const hex = color.toUpperCase();
    setPicked(hex);
    dispatch(applyBankDelta({ type: "accountColor", iban: account.iban, cardColor: hex }));
    saver.maybeExecute(hex);
  };

  const togglePicker = () => {
    if (pickerOpen) saver.flush();
    else setPicked(current || BANK.green.toUpperCase());
    setPickerOpen(!pickerOpen);
  };

  const body = (
    <>
      <div className="flex flex-wrap items-center gap-[calc(var(--u)*8)]">
        <button
          type="button"
          onClick={() => void save("")}
          className={cn("flex h-[calc(var(--u)*30)] cursor-pointer items-center gap-[calc(var(--u)*5)] rounded-full border px-[calc(var(--u)*10)] text-[calc(var(--u)*13)] leading-none transition duration-150 active:scale-94", current === "" ? "text-white" : "text-[rgba(255,255,255,0.6)]")}
          style={{ borderColor: current === "" ? BANK.green : "rgba(255,255,255,0.12)" }}
        >
          <RotateCcw className="size-[calc(var(--u)*12)]" strokeWidth={2.2} />
          {lang("UI_BANK_SET_COLOR_DEFAULT")}
        </button>
        {PRESETS.map((color) => {
          const active = current === color;
          return (
            <button
              key={color}
              type="button"
              onClick={() => void save(color)}
              className={cn("flex size-[calc(var(--u)*30)] cursor-pointer items-center justify-center rounded-full border-2 bg-clip-padding transition duration-150 active:scale-92", active ? "border-white" : "border-transparent")}
              style={{ background: color }}
            >
              {active && <Check className="size-[calc(var(--u)*14)]" strokeWidth={3} style={{ color: DARK_CHECK.has(color) ? "#141414" : "#F5F5F5" }} />}
            </button>
          );
        })}
        <button
          type="button"
          onClick={togglePicker}
          className={cn("relative flex size-[calc(var(--u)*30)] cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 bg-clip-padding transition duration-150 [transform:translateZ(0)] active:scale-92", isCustom || pickerOpen ? "border-white" : "border-transparent")}
          style={{ background: isCustom ? current : undefined }}
        >
          {!isCustom && <span className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(#E52323, #F5A623, #36FF9F, #2F69FF, #A855F7, #E52323)" }} />}
          {isCustom && <Check className="relative size-[calc(var(--u)*14)] text-[#F5F5F5] [filter:drop-shadow(0_0_2px_rgba(0,0,0,0.8))]" strokeWidth={3} />}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {pickerOpen && (
          <motion.div key="picker" {...anim.bankExpand} className="overflow-hidden">
            <div className="bank-color-picker flex flex-col gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*15)] p-[calc(var(--u)*10)]" style={{ background: BANK.bar }}>
              <HexColorPicker color={picked} onChange={preview} />
              <div className="flex items-center justify-between text-[calc(var(--u)*13)] leading-none">
                <span style={{ color: BANK.text50 }}>{lang("UI_BANK_SET_COLOR_CUSTOM")}</span>
                <span className="flex items-center gap-[calc(var(--u)*6)] font-semibold text-white tabular-nums">
                  <span className="size-[calc(var(--u)*14)] rounded-[calc(var(--u)*4)] border border-[rgba(255,255,255,0.2)]" style={{ background: picked }} />
                  {picked}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
  if (bare) return <div className="flex flex-col gap-[calc(var(--u)*10)]">{body}</div>;
  return <BankSection title={lang("UI_BANK_SET_CARD_COLOR")}>{body}</BankSection>;
}
