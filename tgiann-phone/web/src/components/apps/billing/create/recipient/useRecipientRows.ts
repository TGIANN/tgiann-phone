import { useMemo } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatPhoneNumber } from "@/lib/format";
import type { RecipientKind } from "@/components/apps/billing/create/recipient/RecipientGlyph";
import type { BillingNearbyPlayer, BillingRecipient } from "@/types/billing";

export type RecipientSource = "contacts" | "nearby";

export interface RecipientRow {
  key: string;
  kind: RecipientKind;
  title: string;
  subtitle: string;
  avatarUrl?: string;
  recipient: BillingRecipient;
}

/** 7..12 digits typed into the search: offered as a raw number to bill. */
const typedNumber = (query: string) => {
  const digits = query.replace(/[\s()+-]/g, "");
  return /^\d{7,12}$/.test(digits) ? digits : null;
};

/** Rows of the current source filtered by the (debounced) query; Contacts gets a "Send to {number}" row first when a number is typed. */
export function useRecipientRows(source: RecipientSource, query: string, players: BillingNearbyPlayer[] | null): RecipientRow[] {
  const lang = useLang();
  const contacts = useAppSelector((s) => s.contacts.contacts);

  return useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    const match = (name: string, id: string) => !q || name.toLowerCase().includes(q) || (digits !== "" && id.includes(digits));

    if (source === "nearby") {
      return (players ?? [])
        .filter((p) => match(p.name, String(p.source)))
        .map((p) => ({ key: `n${p.source}`, kind: "nearby" as const, title: p.name, subtitle: `#${p.source}`, recipient: { kind: "source" as const, value: String(p.source), label: p.name, picked: true } }));
    }

    const rows: RecipientRow[] = contacts
      .filter((c) => match(c.name, c.number))
      .map((c) => ({ key: `c${c.id}`, kind: "contact" as const, title: c.name, subtitle: formatPhoneNumber(c.number), avatarUrl: c.avatarUrl, recipient: { kind: "number" as const, value: c.number, label: c.name, picked: true } }));

    const number = typedNumber(q);
    if (number) {
      const formatted = formatPhoneNumber(number);
      rows.unshift({ key: "typed", kind: "number", title: lang("UI_BILLING_USE_NUMBER", formatted), subtitle: formatted, recipient: { kind: "number", value: number, label: formatted, picked: false } });
    }
    return rows;
  }, [source, query, players, contacts, lang]);
}
