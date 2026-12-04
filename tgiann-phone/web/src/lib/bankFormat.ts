import store from "@/app/store";
import { formatMoney } from "@/lib/money";

/** Amounts in the tgiann-core money locale (lib/money). */
export function formatBankMoney(amount: number | null | undefined): string {
  return formatMoney(amount);
}

/** "0000  **** **** 5743 2657" — the IBAN's first and last two groups stay readable. */
export function maskIban(iban: string): string {
  const clean = iban.replace(/\s/g, "");
  const groups = clean.match(/.{1,4}/g) ?? [clean];
  if (groups.length < 4) return groups.join(" ");
  const masked = groups.map((g, i) => (i === 0 || i >= groups.length - 2 ? g : "*".repeat(g.length)));
  return `${masked[0]}  ${masked.slice(1).join(" ")}`;
}

/** "0000 0074 1234 5678 9012" */
export function formatIban(iban: string): string {
  return (iban.replace(/\s/g, "").match(/.{1,4}/g) ?? [iban]).join(" ");
}

const dateFormats = new Map<string, Intl.DateTimeFormat>();

/** Short day, month and 24 h time in the phone language ("24 Haz 16:42", "Jun 24, 16:42"). */
function dateFormat(): Intl.DateTimeFormat {
  const lang = store.getState().lang.current ?? "en";
  const locale = lang === "en" ? "en-US" : lang;
  let format = dateFormats.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    dateFormats.set(locale, format);
  }
  return format;
}

/** Bank and bill rows carry epoch seconds (server os.time), ms or a MySQL date string. */
export function formatBankDate(timestamp: number | string | null | undefined): string {
  if (timestamp === null || timestamp === undefined) return "";
  const date = typeof timestamp === "number" ? new Date(timestamp < 1e12 ? timestamp * 1000 : timestamp) : new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return dateFormat().format(date);
}

/** Digits only, capped so a typo can never become a giant transfer. */
export function parseAmount(raw: string): number {
  const digits = raw.replace(/\D/g, "").slice(0, 12);
  return digits ? Number(digits) : 0;
}
