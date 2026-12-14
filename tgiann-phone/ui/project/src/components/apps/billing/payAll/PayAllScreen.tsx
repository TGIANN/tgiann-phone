import { useEffect, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { setPayAllOpen } from "@/store/billingSlice";
import { formatBankMoney } from "@/lib/bankFormat";
import { cn } from "@/lib/utils";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK } from "@/components/apps/bank/bankIcons";
import PaySheet from "@/components/apps/billing/PaySheet";
import { billingApi } from "@/components/apps/billing/billingApi";
import { useBillingToast } from "@/components/apps/billing/useBilling";
import PayAllRow, { PAY_ALL_ROW_H } from "@/components/apps/billing/payAll/PayAllRow";
import type { BillingPayAllItem, BillingPayAllPreview, BillingPayOption } from "@/types/billing";

type Row =
  | { kind: "head" }
  | { kind: "title"; label: string; note?: string }
  | { kind: "item"; item: BillingPayAllItem; first: boolean; last: boolean }
  | { kind: "empty" };

const FOOTER_H = 96;

function Head({ preview }: { preview: BillingPayAllPreview }) {
  const lang = useLang();
  const items = preview.items ?? [];
  const parts = items.reduce((sum, x) => sum + x.parts, 0);
  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*20)] p-[calc(var(--u)*18)]" style={{ background: BANK.bar }}>
      <p className="text-[calc(var(--u)*13)] leading-none font-medium" style={{ color: BANK.text50 }}>
        {lang("UI_BILLING_PAY_ALL_TOTAL")}
      </p>
      <p className="text-[calc(var(--u)*34)] leading-none font-bold tracking-[-0.02em] text-white tabular-nums">{formatBankMoney(preview.total ?? 0)}</p>
      <p className="text-[calc(var(--u)*13)] leading-[1.35] font-medium" style={{ color: BANK.text50 }}>
        {parts > 0 ? lang("UI_BILLING_PAY_ALL_COUNT_PARTS", items.length, parts) : lang("UI_BILLING_PAY_ALL_COUNT", items.length)}
      </p>
    </div>
  );
}

/** Pay all: the invoices that get paid and how much each one takes, the ones that need a signature first,
 *  then one payment for the total from the picked money source. */
export default function PayAllScreen() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const toast = useBillingToast();
  const [preview, setPreview] = useState<BillingPayAllPreview | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const close = () => dispatch(setPayAllOpen(false));

  useEffect(() => {
    let alive = true;
    void billingApi
      .payAllPreview()
      .then((r) => alive && setPreview(r?.ok ? r : { ok: false, items: [], skipped: [], total: 0 }))
      .catch(() => alive && setPreview({ ok: false, items: [], skipped: [], total: 0 }));
    return () => {
      alive = false;
    };
  }, []);

  const items = preview?.items ?? [];
  const skipped = preview?.skipped ?? [];
  const rows: Row[] = [];
  if (preview) {
    rows.push({ kind: "head" }, { kind: "title", label: lang("UI_BILLING_PAY_ALL_LIST") });
    if (items.length === 0) rows.push({ kind: "empty" });
    items.forEach((item, i) => rows.push({ kind: "item", item, first: i === 0, last: i === items.length - 1 }));
    if (skipped.length) {
      rows.push({ kind: "title", label: lang("UI_BILLING_PAY_ALL_SKIPPED"), note: lang("UI_BILLING_PAY_ALL_SKIPPED_HINT") });
      skipped.forEach((item, i) => rows.push({ kind: "item", item, first: i === 0, last: i === skipped.length - 1 }));
    }
  }

  const pay = async (option: BillingPayOption) => {
    setPicking(false);
    setBusy(true);
    try {
      const result = await billingApi.payAll(
        items.map((x) => x.id),
        option.id
      );
      if (toast(result)) close();
    } finally {
      setBusy(false);
    }
  };

  return (
    <BankScreen title={lang("UI_BILLING_PAY_ALL")} onBack={close}>
      {(onScroll) => (
        <>
          {!preview ? (
            <p className="pt-[calc(var(--u)*140)] text-center text-[calc(var(--u)*15)]" style={{ color: BANK.text50 }}>
              {lang("UI_BILLING_LOADING")}
            </p>
          ) : (
            <VirtualList<Row>
              items={rows}
              getItemKey={(row, i) => (row.kind === "item" ? row.item.id : `${row.kind}-${i}`)}
              estimateSize={PAY_ALL_ROW_H}
              paddingStart={SUB_SCREEN_TOP}
              paddingEnd={FOOTER_H + 20}
              onScroll={onScroll}
              className="absolute inset-0 px-[calc(var(--u)*12)]"
              renderItem={(row) => {
                if (row.kind === "head") return <Head preview={preview} />;
                if (row.kind === "title")
                  return (
                    <div className="flex flex-col gap-[calc(var(--u)*6)] px-[calc(var(--u)*4)] pt-[calc(var(--u)*22)] pb-[calc(var(--u)*8)]">
                      <p className="text-[calc(var(--u)*12)] leading-none font-medium tracking-[0.04em] uppercase" style={{ color: BANK.text50 }}>
                        {row.label}
                      </p>
                      {row.note && (
                        <p className="text-[calc(var(--u)*12)] leading-[1.35]" style={{ color: BANK.text50 }}>
                          {row.note}
                        </p>
                      )}
                    </div>
                  );
                if (row.kind === "empty")
                  return (
                    <p className="rounded-[calc(var(--u)*14)] px-[calc(var(--u)*14)] py-[calc(var(--u)*16)] text-[calc(var(--u)*14)]" style={{ background: BANK.bar, color: BANK.text50 }}>
                      {lang("UI_BILLING_PAY_ALL_NOTHING")}
                    </p>
                  );
                return (
                  <div className={cn("px-[calc(var(--u)*12)]", row.first && "rounded-t-[calc(var(--u)*14)]", row.last && "rounded-b-[calc(var(--u)*14)]")} style={{ background: BANK.bar }}>
                    <PayAllRow item={row.item} divider={!row.last} />
                  </div>
                );
              }}
            />
          )}
          {items.length > 0 && (
            <div className="absolute inset-x-0 bottom-0 z-10 px-[calc(var(--u)*16)] pt-[calc(var(--u)*12)] pb-[calc(var(--u)*34)]" style={{ background: BANK.bg, borderTop: `1px solid ${BANK.line}` }}>
              <button
                type="button"
                disabled={busy}
                onClick={() => setPicking(true)}
                className="flex h-[calc(var(--u)*50)] w-full cursor-pointer items-center justify-center rounded-[calc(var(--u)*14)] text-[calc(var(--u)*16)] font-semibold text-black transition-[transform,filter,opacity,translate,scale,rotate] duration-150 hover:brightness-110 active:scale-98 disabled:cursor-default disabled:opacity-50"
                style={{ background: BANK.green }}
              >
                {lang("UI_BILLING_PAY_ALL_BUTTON", formatBankMoney(preview?.total ?? 0))}
              </button>
            </div>
          )}
          <PaySheet open={picking} total={preview?.total ?? 0} label={lang("UI_BILLING_PAY_ALL_TOTAL")} busy={busy} onClose={() => setPicking(false)} onPick={(option) => void pay(option)} />
        </>
      )}
    </BankScreen>
  );
}
