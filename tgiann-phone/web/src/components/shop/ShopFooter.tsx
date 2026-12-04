import { useLang } from "@/hooks/useLang";
import { SHOP_SHIFT_MULTIPLIER, shopKeyChipClass } from "@/components/shop/shopTuning";

/** Key hints in the bottom right, like the inventory shortcut bar. */
export default function ShopFooter() {
  const lang = useLang();
  const hints = [
    { key: lang("UI_SHOP_HINT_CLICK"), label: lang("UI_SHOP_HINT_ADD") },
    { key: lang("UI_SHOP_HINT_SHIFT_CLICK"), label: `x${SHOP_SHIFT_MULTIPLIER}` },
    { key: "ESC", label: lang("UI_SHOP_CLOSE") },
  ];

  return (
    <div className="flex items-center justify-end gap-[2vh] font-inter text-[1.2vh] text-tgi-light">
      {hints.map((hint, index) => (
        <div key={hint.key} className="flex items-center gap-[0.8vh]">
          <span className={shopKeyChipClass}>{hint.key}</span>
          <span className="font-semibold tracking-[0.04em] uppercase">{hint.label}</span>
          {index < hints.length - 1 && <span className="ml-[1.4vh] text-tgi-secondary">/</span>}
        </div>
      ))}
    </div>
  );
}
