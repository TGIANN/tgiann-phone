import { useCallback, useMemo, useState, type UIEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import RollingNumber from "@/components/common/RollingNumber";
import { Tag } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { moneyNumberProps } from "@/lib/money";
import { formatBankMoney } from "@/lib/bankFormat";
import VirtualList from "@/components/VirtualList";
import { BANK, BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import { useDraftSender } from "@/components/apps/billing/useBilling";
import { WIZARD_FOOTER_H, WIZARD_HEADER_H, draftItems, draftMoney } from "@/components/apps/billing/create/wizard";
import ItemRow, { ITEM_ROW_H } from "@/components/apps/billing/create/items/ItemRow";
import ItemActions from "@/components/apps/billing/create/items/ItemActions";
import ItemSheet from "@/components/apps/billing/create/items/ItemSheet";
import type { BillingDraftItem } from "@/types/billing";
import EmptyState from "@/components/common/EmptyState";

type Row = { kind: "head" } | { kind: "empty" } | { kind: "item"; item: BillingDraftItem } | { kind: "foot" };

function Subtotal({ subtotal, overLimit, maxAmount }: { subtotal: number; overLimit: boolean; maxAmount: number }) {
  const anim = useAnim();
  const lang = useLang();
  return (
    <div className="pb-[calc(var(--u)*10)]">
      <div className="flex flex-col rounded-[calc(var(--u)*16)] px-[calc(var(--u)*16)] py-[calc(var(--u)*14)]" style={{ background: BANK.bar }}>
        <div className="flex items-center justify-between gap-[calc(var(--u)*12)]">
          <span className="text-[calc(var(--u)*14)] leading-none font-medium" style={{ color: BANK.text70 }}>
            {lang("UI_BILLING_SUBTOTAL")}
          </span>
          <span className="text-[calc(var(--u)*22)] leading-none font-semibold tabular-nums transition-colors duration-150" style={{ color: overLimit ? BANK.red : "#ffffff" }}>
            <RollingNumber value={subtotal} {...moneyNumberProps()} transition={anim.bankNumber.transition} />
          </span>
        </div>
        <AnimatePresence initial={false}>
          {overLimit && (
            <motion.div key="over" {...anim.bankExpand} className="overflow-hidden">
              <p className="pt-[calc(var(--u)*10)] text-right text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] font-medium" style={{ color: BANK.red }}>
                {lang("UI_BILLING_OVER_LIMIT", formatBankMoney(maxAmount))}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function EmptyItems({ listOnly }: { listOnly: boolean }) {
  const lang = useLang();
  return (
    <EmptyState icon={Tag} theme={BANK_EMPTY} size="md" title={lang("UI_BILLING_ITEMS_EMPTY")} desc={lang(listOnly ? "UI_BILLING_LIST_ONLY_HINT" : "UI_BILLING_ITEMS_EMPTY_DESC")} className="py-[calc(var(--u)*28)]" />
  );
}

/** Step 2: running subtotal, the draft lines, add / from-list buttons; lines are edited in a sheet. */
export default function ItemsStep({ onScroll }: { onScroll?: (e: UIEvent<HTMLElement>) => void }) {
  const draft = useAppSelector((s) => s.billing.draft);
  const limits = useAppSelector((s) => s.billing.limits);
  const sender = useDraftSender();
  const items = useMemo(() => draftItems(draft, sender), [draft, sender]);
  const money = draftMoney(draft, sender, limits);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<BillingDraftItem | null>(null);

  const openEdit = useCallback((item: BillingDraftItem) => {
    setEditing(item);
    setSheetOpen(true);
  }, []);
  const openNew = useCallback(() => {
    setEditing(null);
    setSheetOpen(true);
  }, []);

  const rows = useMemo<Row[]>(
    () => [{ kind: "head" }, ...(items.length === 0 ? [{ kind: "empty" as const }] : items.map((item) => ({ kind: "item" as const, item }))), { kind: "foot" }],
    [items]
  );

  return (
    <div className="absolute inset-0">
      <VirtualList<Row>
        items={rows}
        getItemKey={(row) => (row.kind === "item" ? row.item.key : row.kind)}
        estimateSize={ITEM_ROW_H}
        paddingStart={WIZARD_HEADER_H}
        paddingEnd={WIZARD_FOOTER_H + 16}
        onScroll={onScroll}
        className="absolute inset-0 px-[calc(var(--u)*12)]"
        renderItem={(row, index) => {
          if (row.kind === "head") return <Subtotal subtotal={money.subtotal} overLimit={money.overLimit} maxAmount={limits.maxAmount} />;
          if (row.kind === "empty") return <EmptyItems listOnly={sender?.listOnly === true} />;
          if (row.kind === "foot") return <ItemActions onAdd={openNew} />;
          return <ItemRow item={row.item} last={index === rows.length - 2} onEdit={openEdit} />;
        }}
      />
      <ItemSheet open={sheetOpen} item={editing} onClose={() => setSheetOpen(false)} />
    </div>
  );
}
