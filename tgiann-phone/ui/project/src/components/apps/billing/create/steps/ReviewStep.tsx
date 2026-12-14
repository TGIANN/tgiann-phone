import type { UIEvent } from "react";
import { Info } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { BANK } from "@/components/apps/bank/bankIcons";
import { useDraftSender } from "@/components/apps/billing/useBilling";
import { WIZARD_FOOTER_H, WIZARD_HEADER_H } from "@/components/apps/billing/create/wizard";
import ReviewCard from "@/components/apps/billing/create/review/ReviewCard";

/** Step 4: the invoice as the recipient will see it; Back in the footer returns to edit. */
export default function ReviewStep({ onScroll }: { onScroll?: (e: UIEvent) => void }) {
  const lang = useLang();
  const sender = useDraftSender();
  return (
    <div onScroll={onScroll} className="ph-scroll absolute inset-0 overflow-y-auto px-[calc(var(--u)*16)]" style={{ paddingTop: `calc(var(--u) * ${WIZARD_HEADER_H})` }}>
      <div className="flex flex-col gap-[calc(var(--u)*12)]" style={{ paddingBottom: `calc(var(--u) * ${WIZARD_FOOTER_H + 16})` }}>
        <ReviewCard />
        {sender?.type === "player" && (
          <p className="flex items-start gap-[calc(var(--u)*6)] px-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: BANK.text50 }}>
            <Info className="mt-[calc(var(--u)*2)] size-[calc(var(--u)*12)] shrink-0" strokeWidth={2.2} />
            {lang("UI_BILLING_NEEDS_ACCEPT")}
          </p>
        )}
      </div>
    </div>
  );
}
