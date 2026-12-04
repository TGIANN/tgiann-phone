import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarDays } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setDraftTerms } from "@/store/billingSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { GreenButton, PillField } from "@/components/apps/bank/fields";
import ChipPicker, { type ChipOption } from "@/components/apps/billing/ChipPicker";
import { dueDaysInvalid } from "@/components/apps/billing/billingUtils";

const PRESETS = [0, 1, 3, 7, 14];
const CUSTOM = "custom";

/** Mounted with the sheet so every open starts from the draft's value. */
function DueBody({ onClose }: { onClose: () => void }) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const limits = useAppSelector((s) => s.billing.limits);
  const terms = useAppSelector((s) => s.billing.draft.terms);
  const max = limits.maxDueDays ?? 0;
  const presets = PRESETS.filter((days) => days <= max);
  const [custom, setCustom] = useState(!presets.includes(terms.dueDays));
  const [text, setText] = useState(String(terms.dueDays));
  const inputRef = useSheetFocus<HTMLInputElement>(custom);
  const days = text === "" ? Number.NaN : Number(text);
  const invalid = dueDaysInvalid({ ...terms, dueDays: days }, limits);

  const options: ChipOption[] = [
    ...presets.map((d) => ({
      key: String(d),
      label: d === 0 ? lang("UI_BILLING_DUE_NONE") : lang(d === 1 ? "UI_BILLING_DUE_DAY" : "UI_BILLING_DUE_DAYS_SHORT", d),
    })),
    { key: CUSTOM, label: lang("UI_BILLING_DUE_CUSTOM") },
  ];

  const pick = (key: string) => {
    if (key === CUSTOM) {
      setCustom(true);
      return;
    }
    setCustom(false);
    setText(key);
  };

  const done = () => {
    if (invalid) return;
    dispatch(setDraftTerms({ dueDays: days }));
    onClose();
  };

  return (
    <div className="flex flex-col px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
      <ChipPicker options={options} value={custom ? CUSTOM : text} onChange={pick} />
      <AnimatePresence initial={false}>
        {custom && (
          <motion.div key="custom" {...anim.bankExpand} className="overflow-hidden">
            <div className="flex flex-col gap-[calc(var(--u)*8)] pt-[calc(var(--u)*14)]">
              <PillField icon={CalendarDays} invalid={invalid}>
                <input
                  ref={inputRef}
                  inputMode="numeric"
                  value={text}
                  onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 3))}
                  onKeyDown={(e) => e.key === "Enter" && done()}
                  placeholder={lang("UI_BILLING_DUE_MAX", max)}
                  className="h-full min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] leading-none text-white tabular-nums outline-none placeholder:text-[rgba(255,255,255,0.35)]"
                />
              </PillField>
              <p className="px-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-none transition-colors duration-150" style={{ color: invalid ? BANK.red : BANK.text50 }}>
                {lang("UI_BILLING_DUE_MAX", max)}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {!invalid && days > 0 && (
          <motion.div key="collect" {...anim.bankExpand} className="overflow-hidden">
            <p className="px-[calc(var(--u)*6)] pt-[calc(var(--u)*12)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: BANK.text50 }}>
              {lang("UI_BILLING_COLLECT_HINT")}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      <GreenButton label={lang("UI_DONE")} icon={BANK_ICONS.check} disabled={invalid} onPress={done} className="mt-[calc(var(--u)*20)] w-full" />
    </div>
  );
}

/** Due date picker: presets up to the server's limit or a typed number of days. */
export default function DueSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lang = useLang();
  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_BILLING_DUE_AT")} theme="billing" zClass="z-40" draggable={false}>
      <DueBody onClose={onClose} />
    </Sheet>
  );
}
