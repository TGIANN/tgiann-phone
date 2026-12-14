import { PenLine } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { formatBankDate } from "@/lib/bankFormat";
import { BANK } from "@/components/apps/bank/bankIcons";
import { Caption } from "@/components/apps/billing/paper/parts";
import SignatureSvg from "@/components/apps/billing/SignatureSvg";
import PhotoGrid from "@/components/apps/billing/PhotoGrid";
import type { BillingInvoice } from "@/types/billing";

/** Photo attachments (open full screen) and the receiver's signature. */
export default function PaperExtras({ invoice }: { invoice: BillingInvoice }) {
  const lang = useLang();
  const photos = Array.isArray(invoice.photos) ? invoice.photos : [];
  const signature = invoice.signature;
  return (
    <>
      {photos.length > 0 && (
        <div className="mt-[calc(var(--u)*14)] flex flex-col">
          <Caption>{lang("UI_BILLING_ATTACHMENT")}</Caption>
          <PhotoGrid urls={photos} idBase={invoice.id * 100} createdAt={invoice.createdAt} />
        </div>
      )}
      {signature || invoice.signedAt ? (
        <div className="mt-[calc(var(--u)*14)] flex flex-col">
          <Caption>{lang("UI_BILLING_SIGNATURE")}</Caption>
          <div className="flex h-[calc(var(--u)*60)] items-center justify-center overflow-hidden rounded-[calc(var(--u)*12)] bg-white px-[calc(var(--u)*12)]">
            {signature && <SignatureSvg data={signature} className="h-full w-full" />}
          </div>
          <p className="pt-[calc(var(--u)*8)] text-[calc(var(--u)*12)] leading-none" style={{ color: BANK.text50 }}>
            {lang("UI_BILLING_SIGNATURE_SIGNED")}
            {invoice.signedAt ? ` · ${formatBankDate(invoice.signedAt)}` : ""}
          </p>
        </div>
      ) : (
        invoice.requireSignature && (
          <p className="mt-[calc(var(--u)*14)] flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*13)] leading-none" style={{ color: BANK.text50 }}>
            <PenLine className="size-[calc(var(--u)*13)]" strokeWidth={2.2} />
            {lang("UI_BILLING_SIGNATURE_MISSING")}
          </p>
        )
      )}
    </>
  );
}
