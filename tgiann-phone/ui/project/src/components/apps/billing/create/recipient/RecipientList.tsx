import type { UIEvent } from "react";
import { Check, Radar, UserRoundX } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import VirtualList from "@/components/VirtualList";
import { BANK, BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import EmptyState from "@/components/common/EmptyState";
import RecipientGlyph from "@/components/apps/billing/create/recipient/RecipientGlyph";
import type { RecipientRow, RecipientSource } from "@/components/apps/billing/create/recipient/useRecipientRows";
import type { BillingRecipient } from "@/types/billing";

const ROW_H = 60;

const sameRecipient = (a: BillingRecipient | null, b: BillingRecipient) => a !== null && a.kind === b.kind && a.value === b.value;

interface RecipientListProps {
  rows: RecipientRow[];
  selected: BillingRecipient | null;
  loading: boolean;
  source: RecipientSource;
  emptyText: string;
  paddingEnd: number;
  onPick: (recipient: BillingRecipient) => void;
  onScroll?: (e: UIEvent<HTMLElement>) => void;
}

/** Recipient rows of one source; the selected one carries a green check. */
export default function RecipientList({ rows, selected, loading, source, emptyText, paddingEnd, onPick, onScroll }: RecipientListProps) {
  const anim = useAnim();
  return (
    <VirtualList<RecipientRow>
      items={rows}
      loading={loading}
      getItemKey={(row) => row.key}
      estimateSize={ROW_H}
      paddingStart={4}
      paddingEnd={paddingEnd}
      onScroll={onScroll}
      className="min-h-0 flex-1 px-[calc(var(--u)*12)]"
      empty={
        <EmptyState icon={source === "nearby" ? Radar : UserRoundX} theme={BANK_EMPTY} size="md" desc={emptyText} className="pt-[calc(var(--u)*40)]" />
      }
      renderItem={(row, index) => {
        const active = sameRecipient(selected, row.recipient);
        return (
          <button
            type="button"
            aria-pressed={active}
            onClick={() => onPick(row.recipient)}
            className="relative flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] text-left transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-85 active:scale-[0.985] active:opacity-80"
            style={{ height: `calc(var(--u) * ${ROW_H})` }}
          >
            <RecipientGlyph kind={row.kind} name={row.title} avatarUrl={row.avatarUrl} selected={active} />
            <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
              <span className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{row.title}</span>
              {row.kind !== "number" && (
                <span className="truncate text-[calc(var(--u)*13)] leading-[1.3] tabular-nums" style={{ color: BANK.text50 }}>
                  {row.subtitle}
                </span>
              )}
            </span>
            <AnimatePresence initial={false}>
              {active && (
                <motion.span key="check" {...anim.popIn} className="flex shrink-0" style={{ color: BANK.green }}>
                  <Check className="size-[calc(var(--u)*20)]" strokeWidth={2.6} />
                </motion.span>
              )}
            </AnimatePresence>
            {index < rows.length - 1 && <span className="pointer-events-none absolute right-0 bottom-0 left-[calc(var(--u)*50)] h-px" style={{ background: BANK.line }} />}
          </button>
        );
      }}
    />
  );
}
