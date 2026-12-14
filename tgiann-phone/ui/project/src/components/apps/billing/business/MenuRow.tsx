import { useState } from "react";
import { Eye, EyeOff, UtensilsCrossed } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { moneySymbol } from "@/lib/money";
import { formatBankMoney } from "@/lib/bankFormat";
import RemoteImage from "@/components/RemoteImage";
import Tooltip from "@/components/Tooltip";
import { BANK } from "@/components/apps/bank/bankIcons";
import PriceSlider from "@/components/apps/billing/business/PriceSlider";
import type { BillingMenuItem } from "@/types/billing";

interface Props {
  item: BillingMenuItem;
  first: boolean;
  last: boolean;
  onSave: (value: { price?: number; active?: boolean }) => void;
}

/** One menu item in the grouped list: picture, name and state, typed price, show / hide, and the min-max slider under it. */
export default function MenuRow({ item, first, last, onSave }: Props) {
  const lang = useLang();
  const imageUrl = useAppSelector((s) => s.phone.itemImageUrl);
  const [draft, setDraft] = useState(item.price);
  const [text, setText] = useState(String(item.price));
  const [synced, setSynced] = useState(item.price);
  if (synced !== item.price) {
    setSynced(item.price);
    setDraft(item.price);
    setText(String(item.price));
  }

  const typed = Number(text);
  const typedValid = text !== "" && typed >= item.min && typed <= item.max;
  const commit = (price: number) => {
    setDraft(price);
    setText(String(price));
    if (price !== item.price) onSave({ price });
  };
  const commitText = () => (typedValid ? commit(typed) : setText(String(draft)));
  const slide = (price: number) => {
    setDraft(price);
    setText(String(price));
  };

  return (
    <div className={cn("relative bg-[#212121] px-[calc(var(--u)*14)] py-[calc(var(--u)*12)] transition-colors duration-150 hover:bg-[#262626]", first && "rounded-t-[calc(var(--u)*16)]", last && "rounded-b-[calc(var(--u)*16)]")}>
      <div className="flex items-center gap-[calc(var(--u)*12)]">
        <span className={cn("flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center overflow-hidden rounded-[calc(var(--u)*12)] transition-opacity duration-150", !item.active && "opacity-40")} style={{ background: "rgba(255,255,255,0.05)" }}>
          <RemoteImage src={imageUrl ? `${imageUrl}${item.name}.png` : null} alt="" className="size-[82%] object-contain" fallback={<UtensilsCrossed className="size-[calc(var(--u)*18)]" style={{ color: BANK.text50 }} strokeWidth={2} />} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
          <span className={cn("truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold transition-colors duration-150", item.active ? "text-white" : "text-[rgba(255,255,255,0.45)]")} title={item.label}>
            {item.label}
          </span>
          <span className="flex items-center gap-[calc(var(--u)*5)] text-[calc(var(--u)*11)] leading-none font-medium" style={{ color: item.active ? BANK.green : BANK.text50 }}>
            <span className="size-[calc(var(--u)*6)] rounded-full" style={{ background: item.active ? BANK.green : "rgba(255,255,255,0.3)" }} />
            {lang(item.active ? "UI_BILLING_BIZ_MENU_ON" : "UI_BILLING_BIZ_MENU_OFF")}
          </span>
        </span>
        <Tooltip label={lang("UI_BILLING_BIZ_MENU_RANGE", formatBankMoney(item.min), formatBankMoney(item.max))} side="top">
          <label className={cn("flex h-[calc(var(--u)*34)] w-[calc(var(--u)*86)] cursor-text items-center gap-[calc(var(--u)*4)] rounded-[calc(var(--u)*10)] border px-[calc(var(--u)*10)] transition-colors duration-150", typedValid ? "border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.04)] hover:border-[rgba(255,255,255,0.18)] focus-within:border-[rgba(54,255,159,0.6)]" : "border-[rgba(229,35,35,0.8)] bg-[rgba(229,35,35,0.08)]")}>
            <span className="text-[calc(var(--u)*13)] leading-none" style={{ color: BANK.text50 }}>
              {moneySymbol()}
            </span>
            <input
              inputMode="numeric"
              value={text}
              onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 9))}
              onBlur={commitText}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                if (e.key === "Escape") setText(String(draft));
              }}
              className="min-w-0 flex-1 bg-transparent text-right text-[calc(var(--u)*15)] leading-none font-semibold text-white tabular-nums outline-none"
            />
          </label>
        </Tooltip>
        <Tooltip label={lang(item.active ? "UI_BILLING_MENU_HIDE" : "UI_BILLING_MENU_SHOW")} side="left">
          <button
            type="button"
            aria-pressed={item.active}
            onClick={() => onSave({ active: !item.active })}
            className={cn(
              "flex size-[calc(var(--u)*34)] shrink-0 cursor-pointer items-center justify-center rounded-[calc(var(--u)*10)] transition-[background-color,color,transform,translate,scale,rotate] duration-150 active:scale-92",
              item.active ? "bg-[rgba(54,255,159,0.1)] text-[#36ff9f] hover:bg-[rgba(54,255,159,0.2)]" : "bg-[rgba(255,255,255,0.04)] text-[rgba(255,255,255,0.5)] hover:bg-[rgba(255,255,255,0.1)] hover:text-white"
            )}
          >
            {item.active ? <Eye className="size-[calc(var(--u)*17)]" strokeWidth={2.1} /> : <EyeOff className="size-[calc(var(--u)*17)]" strokeWidth={2.1} />}
          </button>
        </Tooltip>
      </div>
      <div className="pt-[calc(var(--u)*12)] pl-[calc(var(--u)*56)]">
        <PriceSlider value={draft} min={item.min} max={item.max} dim={!item.active} onChange={slide} onCommit={commit} />
      </div>
      {!last && <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*70)] h-px" style={{ background: BANK.line }} />}
    </div>
  );
}
