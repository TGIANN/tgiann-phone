import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { BANK } from "@/components/apps/bank/bankIcons";
import InvoiceRow from "@/components/apps/billing/InvoiceRow";
import type { BillingInvoice } from "@/types/billing";

/** Rows present at mount stay still; invoices that arrive later slide in on top (table insert). */
export default function InvoiceCard({ invoices, remember = false }: { invoices: BillingInvoice[]; remember?: boolean }) {
  const anim = useAnim();
  return (
    <div className="flex flex-col overflow-hidden rounded-[calc(var(--u)*14)] px-[calc(var(--u)*12)]" style={{ background: BANK.bar }}>
      <AnimatePresence initial={false}>
        {invoices.map((invoice, i) => (
          <motion.div key={invoice.id} {...anim.bankRow}>
            <InvoiceRow invoice={invoice} outgoing={false} remember={remember} divider={i < invoices.length - 1} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
