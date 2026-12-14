import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import PhotoGrid from "@/components/apps/billing/PhotoGrid";
import { DRAFT_PHOTO_ID_BASE } from "@/components/apps/billing/billingUtils";
import { Caption, Dashed, Meta } from "@/components/apps/billing/paper/parts";
import type { BillingDraft } from "@/store/billingSlice";

/** Terms and extras of the draft: due, split, signature, note and the photos. */
export default function ReviewTerms({ draft }: { draft: BillingDraft }) {
  const lang = useLang();
  const { terms } = draft;
  const [openedAt] = useState(() => Date.now());
  const note = draft.note.trim();
  const due = terms.dueDays <= 0 ? lang("UI_BILLING_DUE_NONE") : lang(terms.dueDays === 1 ? "UI_BILLING_DUE_DAY" : "UI_BILLING_DUE_DAYS_SHORT", terms.dueDays);
  return (
    <>
      <Dashed />
      <Caption>{lang("UI_BILLING_TERMS")}</Caption>
      <Meta label={lang("UI_BILLING_DUE_AT")} value={due} />
      {terms.installmentCount > 1 && <Meta label={lang("UI_BILLING_INSTALLMENTS")} value={`${lang("UI_BILLING_INSTALLMENTS_COUNT", terms.installmentCount)}, ${lang("UI_BILLING_INSTALLMENTS_EVERY", terms.installmentDays)}`} />}
      {terms.requireSignature && <Meta label={lang("UI_BILLING_SIGNATURE_REQUIRED_SHORT")} value={lang("UI_BILLING_SIGNATURE_REQUIRE")} />}
      {note && (
        <p
          className="mt-[calc(var(--u)*14)] rounded-[calc(var(--u)*10)] px-[calc(var(--u)*12)] py-[calc(var(--u)*10)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] break-words"
          style={{
            background: "rgba(255,255,255,0.04)",
            color: "rgba(255,255,255,0.75)",
          }}
        >
          {note}
        </p>
      )}
      {terms.photos.length > 0 && <PhotoGrid urls={terms.photos} idBase={DRAFT_PHOTO_ID_BASE} createdAt={openedAt} className="mt-[calc(var(--u)*14)]" />}
    </>
  );
}
