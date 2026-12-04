import { motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setBankTab, type BankTab } from "@/store/bankSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import SvgIcon from "@/components/SvgIcon";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";

const TABS: { id: BankTab; icon: string; langKey: string }[] = [
  { id: "home", icon: BANK_ICONS.tabHome, langKey: "UI_BANK_TAB_HOME" },
  { id: "transfer", icon: BANK_ICONS.tabTransfer, langKey: "UI_BANK_TAB_TRANSFER" },
  { id: "billings", icon: BANK_ICONS.tabBillings, langKey: "UI_BANK_TAB_BILLINGS" },
  { id: "settings", icon: BANK_ICONS.tabSettings, langKey: "UI_BANK_TAB_SETTINGS" },
];

export const TAB_BAR_H = 92;

/** Bottom bar: four tabs, a blue tinted thumb slides to the active one, pending-request badge on billings. */
export default function BankTabBar() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const tab = useAppSelector((s) => s.bank.tab);
  const simple = useAppSelector((s) => s.bank.simple);
  const tabs = simple ? TABS.filter((x) => x.id === "home" || x.id === "transfer") : TABS;
  const pending = useAppSelector((s) => s.bank.accounts.reduce((n, acc) => n + acc.notifications.filter((x) => x.type === "wants").length, 0));

  const index = Math.max(0, tabs.findIndex((x) => x.id === tab));

  return (
    <div className="flex shrink-0 items-start border-t px-[calc(var(--u)*8)] pt-[calc(var(--u)*8)]" style={{ height: `calc(var(--u) * ${TAB_BAR_H})`, background: BANK.bar, borderColor: "rgba(255,255,255,0.05)" }}>
      <div className="relative flex h-[calc(var(--u)*54)] min-w-0 flex-1">
        <motion.span aria-hidden className="absolute inset-y-0 left-0 px-[calc(var(--u)*2)]" style={{ width: `${100 / tabs.length}%` }} initial={false} animate={{ x: `${index * 100}%` }} transition={anim.bankThumb.transition}>
          <span className="block size-full rounded-[calc(var(--u)*12)] bg-[rgba(47,105,255,0.12)]" />
        </motion.span>
        {tabs.map(({ id, icon, langKey }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => dispatch(setBankTab(id))}
              className={cn("relative flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-[calc(var(--u)*5)] rounded-[calc(var(--u)*12)] transition-[color,transform,translate,scale,rotate] duration-150 active:scale-94", !active && "hover:text-white")}
              style={{ color: active ? BANK.blue : BANK.text50 }}
            >
              <SvgIcon svg={icon} className="relative size-[calc(var(--u)*24)] shrink-0" />
              <span className="relative max-w-full truncate px-[calc(var(--u)*2)] text-[calc(var(--u)*12)] leading-[1.3] font-medium whitespace-nowrap">{lang(langKey)}</span>
              {id === "billings" && pending > 0 && (
                <span className="absolute top-[calc(var(--u)*4)] left-[calc(50%+var(--u)*6)] flex h-[calc(var(--u)*14)] min-w-[calc(var(--u)*14)] items-center justify-center rounded-full bg-[#e52323] px-[calc(var(--u)*4)] text-[calc(var(--u)*10)] leading-none font-semibold text-white tabular-nums">
                  {pending > 99 ? "99+" : pending}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
