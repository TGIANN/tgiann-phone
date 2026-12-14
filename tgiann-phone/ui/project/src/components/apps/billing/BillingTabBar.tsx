import { motion } from "motion/react";
import { LayoutGrid, ReceiptText, SquarePen, Store, type LucideIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setBillingTab } from "@/store/billingSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { BANK } from "@/components/apps/bank/bankIcons";
import type { BillingTab } from "@/types/billing";

const TABS: { id: BillingTab; icon: LucideIcon; langKey: string }[] = [
  { id: "summary", icon: LayoutGrid, langKey: "UI_BILLING_TAB_SUMMARY" },
  { id: "invoices", icon: ReceiptText, langKey: "UI_BILLING_TAB_INVOICES" },
  { id: "create", icon: SquarePen, langKey: "UI_BILLING_TAB_NEW" },
  { id: "business", icon: Store, langKey: "UI_BILLING_TAB_BUSINESS" },
];

export const BILLING_TAB_BAR_H = 92;

/** Bottom bar, same build as the Bank app's; the invoices tab carries a badge for everything waiting on the player. Business only shows for bosses and owners. */
export default function BillingTabBar() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const tab = useAppSelector((s) => s.billing.tab);
  const waiting = useAppSelector((s) => s.billing.summary.pendingCount + s.billing.summary.unpaidCount);
  const manages = useAppSelector((s) => s.billing.senders.some((x) => x.manager && x.type !== "player"));
  const tabs = manages ? TABS : TABS.filter((x) => x.id !== "business");
  const index = Math.max(0, tabs.findIndex((x) => x.id === tab));

  return (
    <div className="flex shrink-0 items-start border-t px-[calc(var(--u)*8)] pt-[calc(var(--u)*8)]" style={{ height: `calc(var(--u) * ${BILLING_TAB_BAR_H})`, background: BANK.bar, borderColor: "rgba(255,255,255,0.05)" }}>
      <div className="relative flex h-[calc(var(--u)*54)] min-w-0 flex-1">
        <motion.span aria-hidden className="absolute inset-y-0 left-0 px-[calc(var(--u)*2)]" style={{ width: `${100 / tabs.length}%` }} initial={false} animate={{ x: `${index * 100}%` }} transition={anim.bankThumb.transition}>
          <span className="block size-full rounded-[calc(var(--u)*12)] bg-[rgba(54,255,159,0.1)]" />
        </motion.span>
        {tabs.map(({ id, icon: Icon, langKey }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => dispatch(setBillingTab(id))}
              className={cn("relative flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-[calc(var(--u)*5)] rounded-[calc(var(--u)*12)] transition-[color,transform,translate,scale,rotate] duration-150 active:scale-94", !active && "hover:text-white")}
              style={{ color: active ? BANK.green : BANK.text50 }}
            >
              <Icon className="relative size-[calc(var(--u)*22)] shrink-0" strokeWidth={2} />
              <span className="relative max-w-full truncate px-[calc(var(--u)*2)] text-[calc(var(--u)*12)] leading-[1.3] font-medium whitespace-nowrap">{lang(langKey)}</span>
              {id === "invoices" && waiting > 0 && (
                <span className="absolute top-[calc(var(--u)*4)] left-[calc(50%+var(--u)*6)] flex h-[calc(var(--u)*14)] min-w-[calc(var(--u)*14)] items-center justify-center rounded-full bg-[#e52323] px-[calc(var(--u)*4)] text-[calc(var(--u)*10)] leading-none font-semibold text-white tabular-nums">
                  {waiting > 99 ? "99+" : waiting}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
