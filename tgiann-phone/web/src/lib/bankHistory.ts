import type { BankHistory, BankHistoryChannel, BankHistoryI18n, BankLocalizedText } from "@/types/bank";

/** Plain text as is; a per-language map falls back to English, then to any text it has. */
export function pickLocalized(value: BankLocalizedText | null | undefined, code: string | null): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  return (code ? value[code] : undefined) ?? value.en ?? Object.values(value)[0] ?? "";
}

function historyI18n(row: BankHistory): BankHistoryI18n | null {
  const raw = row.i18n;
  if (!raw) return null;
  if (typeof raw !== "string") return raw;
  try {
    return JSON.parse(raw) as BankHistoryI18n;
  } catch {
    return null;
  }
}

/** Name or note in the player's language when the script sent translations. */
export function historyText(row: BankHistory, field: "name" | "note", code: string | null): string {
  const translated = code ? historyI18n(row)?.[field]?.[code] : undefined;
  return translated ?? row[field] ?? "";
}

/** Rows written before channels existed fall back to what their type implies. */
export function historyChannelName(row: BankHistory): string {
  if (row.channel) return row.channel;
  if (row.type === "deposit" || row.type === "withdraw") return "atm";
  return row.targetIban ? "transfer" : "system";
}

export function channelText(channel: BankHistoryChannel | undefined, name: string, code: string | null): string {
  return channel ? pickLocalized(channel.label, code) || name : name;
}
