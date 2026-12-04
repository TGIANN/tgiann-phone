export type NumberToken = { key: string; digit: number; text: string } | { key: string; digit: null; text: string };

const formatters = new Map<string, Intl.NumberFormat>();

export function numberFormatter(locales?: string | string[], format?: Intl.NumberFormatOptions): Intl.NumberFormat {
  const id = JSON.stringify([locales ?? null, format ?? null]);
  let formatter = formatters.get(id);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locales, format);
    formatters.set(id, formatter);
  }
  return formatter;
}

/** Integer digits are keyed from the right and fraction digits from the left, so a growing number keeps its slots. */
export function numberTokens(formatter: Intl.NumberFormat, value: number): NumberToken[] {
  const parts = formatter.formatToParts(value);
  const intCount = parts.reduce((n, p) => (p.type === "integer" ? n + p.value.length : n), 0);
  const seen: Record<string, number> = {};
  const tokens: NumberToken[] = [];
  let intSeen = 0;
  let fracSeen = 0;
  for (const part of parts) {
    if (part.type === "integer" || part.type === "fraction") {
      for (const ch of part.value) {
        const key = part.type === "integer" ? `i${intCount - 1 - intSeen++}` : `f${fracSeen++}`;
        tokens.push(ch >= "0" && ch <= "9" ? { key, digit: ch.charCodeAt(0) - 48, text: ch } : { key, digit: null, text: ch });
      }
    } else if (part.type === "group") {
      tokens.push({ key: `g${intCount - intSeen}`, digit: null, text: part.value });
    } else {
      const n = seen[part.type] ?? 0;
      seen[part.type] = n + 1;
      tokens.push({ key: `${part.type}${n}`, digit: null, text: part.value });
    }
  }
  return tokens;
}
