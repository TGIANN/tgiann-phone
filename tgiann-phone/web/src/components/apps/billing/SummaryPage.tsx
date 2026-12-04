import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlarmClock, ChevronRight, PartyPopper } from "lucide-react";
import { faWallet } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import RollingNumber from "@/components/common/RollingNumber";
import { moneyNumberProps } from "@/lib/money";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setBillingBox, setBillingTab, setPayAllOpen } from "@/store/billingSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { isOverdue } from "@/lib/dueTime";
import { BANK } from "@/components/apps/bank/bankIcons";
import { SettingsGroup } from "@/components/apps/bank/settingsParts";
import InvoiceCard from "@/components/apps/billing/summary/InvoiceCard";
import ResolveGroup from "@/components/apps/billing/summary/ResolveGroup";
import CityGroup from "@/components/apps/billing/summary/CityGroup";

const PREVIEW = 4;

/** Summary tab: what the player owes as one big number, then what needs an answer and what needs paying. */
export default function SummaryPage() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const summary = useAppSelector((s) => s.billing.summary);
  const received = useAppSelector((s) => s.billing.boxes.received.invoices);
  const pending = useMemo(() => received.filter((x) => x.status === "pending").slice(0, PREVIEW), [received]);
  const overdue = useMemo(() => received.filter((x) => isOverdue(x)).slice(0, PREVIEW), [received]);
  const disputed = useMemo(() => received.filter((x) => x.status === "disputed").slice(0, PREVIEW), [received]);
  const unpaid = useMemo(() => received.filter((x) => x.status === "unpaid" && !isOverdue(x)).slice(0, PREVIEW), [received]);
  const overdueCount = summary.overdueCount ?? 0;
  const clear = summary.unpaidCount === 0;

  const seeAll = () => {
    dispatch(setBillingBox("received"));
    dispatch(setBillingTab("invoices"));
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*22)] px-[calc(var(--u)*12)] pb-[calc(var(--u)*24)]">
      <div className="relative flex min-h-[calc(var(--u)*150)] flex-col justify-end overflow-hidden rounded-[calc(var(--u)*20)] p-[calc(var(--u)*18)]" style={{ background: BANK.bar }}>
        <span className="pointer-events-none absolute -top-[calc(var(--u)*60)] -right-[calc(var(--u)*40)] size-[calc(var(--u)*200)] rounded-full" style={{ background: `radial-gradient(circle, ${clear ? "rgba(54,255,159,0.22)" : "rgba(229,35,35,0.22)"}, rgba(0,0,0,0) 70%)` }} />
        <p className="relative text-[calc(var(--u)*13)] leading-none font-medium" style={{ color: BANK.text50 }}>
          {lang("UI_BILLING_DUE")}
        </p>
        <p className="relative mt-[calc(var(--u)*8)] text-[calc(var(--u)*34)] leading-none font-bold tracking-[-0.02em] text-white tabular-nums">
          <RollingNumber value={summary.unpaidTotal} {...moneyNumberProps()} transition={anim.bankNumber.transition} />
        </p>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p key={clear ? "clear" : "due"} {...anim.bankValue} className="relative mt-[calc(var(--u)*10)] flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*13)] leading-none font-medium" style={{ color: clear ? BANK.green : BANK.red }}>
            {clear && <PartyPopper className="size-[calc(var(--u)*14)]" strokeWidth={2.2} />}
            {clear ? lang("UI_BILLING_ALL_CLEAR") : lang("UI_BILLING_DUE_COUNT", summary.unpaidCount)}
          </motion.p>
        </AnimatePresence>
        <AnimatePresence initial={false}>
          {!clear && overdueCount > 0 && (
            <motion.p key="overdue" {...anim.bankValue} className="relative mt-[calc(var(--u)*6)] flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*13)] leading-none font-semibold" style={{ color: BANK.red }}>
              <AlarmClock className="size-[calc(var(--u)*14)]" strokeWidth={2.2} />
              {lang("UI_BILLING_OVERDUE_COUNT", overdueCount)}
            </motion.p>
          )}
        </AnimatePresence>
        {!clear && (
          <button
            type="button"
            onClick={() => dispatch(setPayAllOpen(true))}
            className="relative mt-[calc(var(--u)*16)] flex h-[calc(var(--u)*44)] cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*12)] text-[calc(var(--u)*15)] font-semibold text-black transition-[transform,filter,translate,scale,rotate] duration-150 hover:brightness-110 active:scale-98"
            style={{ background: BANK.green }}
          >
            <FaIcon icon={faWallet} className="size-[calc(var(--u)*14)]" />
            {lang("UI_BILLING_PAY_ALL")}
          </button>
        )}
      </div>

      {pending.length > 0 && (
        <SettingsGroup title={`${lang("UI_BILLING_PENDING_TITLE")} · ${summary.pendingCount}`}>
          <InvoiceCard invoices={pending} />
        </SettingsGroup>
      )}

      {overdue.length > 0 && (
        <SettingsGroup title={lang("UI_BILLING_OVERDUE_GROUP")}>
          <InvoiceCard invoices={overdue} />
        </SettingsGroup>
      )}

      {unpaid.length > 0 && (
        <SettingsGroup title={lang("UI_BILLING_UNPAID_TITLE")}>
          <InvoiceCard invoices={unpaid} />
          {summary.unpaidCount > unpaid.length + overdue.length && (
            <button type="button" onClick={seeAll} className="flex cursor-pointer items-center gap-[calc(var(--u)*2)] self-end text-[calc(var(--u)*13)] leading-none font-medium text-[#2f69ff] transition-opacity duration-150 active:opacity-60">
              {lang("UI_BILLING_SEE_ALL")}
              <ChevronRight className="size-[calc(var(--u)*14)]" strokeWidth={2.4} />
            </button>
          )}
        </SettingsGroup>
      )}

      {disputed.length > 0 && (
        <SettingsGroup title={lang("UI_BILLING_SUMMARY_DISPUTED")}>
          <InvoiceCard invoices={disputed} />
        </SettingsGroup>
      )}

      <ResolveGroup />

      <CityGroup />
    </div>
  );
}
