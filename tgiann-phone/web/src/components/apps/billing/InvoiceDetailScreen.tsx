import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openInvoice } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK } from "@/components/apps/bank/bankIcons";
import InvoicePaper from "@/components/apps/billing/InvoicePaper";
import PaySheet from "@/components/apps/billing/PaySheet";
import SignatureSheet from "@/components/apps/billing/SignatureSheet";
import RefundSheet from "@/components/apps/billing/RefundSheet";
import DisputeSheet from "@/components/apps/billing/DisputeSheet";
import ResolveSheet from "@/components/apps/billing/ResolveSheet";
import InvoiceActions from "@/components/apps/billing/detail/InvoiceActions";
import { useInvoiceActions } from "@/components/apps/billing/detail/useInvoiceActions";
import { useInvoice } from "@/components/apps/billing/useBilling";

/** Pushed invoice screen: the receipt, then the actions that fit (answer, pay, dispute, refund, settle or cancel). */
export default function InvoiceDetailScreen() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const id = useAppSelector((s) => s.billing.openInvoiceId);
  const invoice = useInvoice(id);
  const actions = useInvoiceActions(invoice);
  const { busy, confirm, sheet } = actions;
  const closeSheet = () => actions.setSheet(null);

  return (
    <BankScreen title={lang("UI_BILLING_INVOICE")} onBack={() => dispatch(openInvoice(null))}>
      {(onScroll) => (
        <div className="absolute inset-0 flex flex-col">
          <div onScroll={onScroll} className="ph-scroll min-h-0 flex-1 overflow-y-auto px-[calc(var(--u)*12)] pb-[calc(var(--u)*20)]" style={{ paddingTop: `calc(var(--u) * ${SUB_SCREEN_TOP})` }}>
            {invoice ? (
              <InvoicePaper invoice={invoice} />
            ) : (
              <p className="pt-[calc(var(--u)*60)] text-center text-[calc(var(--u)*15)]" style={{ color: BANK.text50 }}>
                {lang("UI_BILLING_LOADING")}
              </p>
            )}
          </div>

          <InvoiceActions invoice={invoice} actions={actions} />

          {invoice && (
            <>
              <PaySheet open={actions.paying} total={actions.payNow} label={actions.part ? lang("UI_BILLING_PAY_INSTALLMENT", actions.part.seq) : undefined} busy={busy} onClose={() => actions.setPaying(false)} onPick={actions.pay} />
              <RefundSheet open={sheet === "refund"} refundable={actions.refundable} busy={busy} onClose={closeSheet} onSubmit={actions.refund} />
              <DisputeSheet open={sheet === "dispute"} busy={busy} onClose={closeSheet} onSubmit={actions.dispute} />
              <ResolveSheet open={sheet === "resolve"} total={invoice.total} paid={actions.paid} refundable={actions.refundable} busy={busy} onClose={closeSheet} onSubmit={actions.resolve} />
            </>
          )}
          <SignatureSheet open={actions.signing !== null} onClose={() => actions.setSigning(null)} onDone={actions.onSigned} doneLabel={lang(actions.signing === "pay" ? "UI_BILLING_SIGNATURE_PAY" : "UI_BILLING_SIGNATURE_ACCEPT")} />

          <Dialog
            theme="billing"
            open={confirm !== null}
            title={lang(confirm === "cancel" ? "UI_BILLING_CANCEL_TITLE" : "UI_BILLING_DECLINE_TITLE")}
            message={actions.confirmMessage}
            onClose={() => actions.setConfirm(null)}
            actions={[
              { label: lang("UI_BILLING_KEEP"), onPress: () => actions.setConfirm(null) },
              { label: lang(confirm === "cancel" ? "UI_BILLING_CANCEL" : "UI_BILLING_DECLINE"), danger: true, bold: true, onPress: actions.confirmAction },
            ]}
          />
        </div>
      )}
    </BankScreen>
  );
}
