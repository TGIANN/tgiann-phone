/** Config perk lines in the phone's language, English (or the first value) when that language is missing. */
export function localizedPerks(
  entries: Record<string, string>[] | undefined,
  lang: string | null,
): string[] {
  if (!entries) return [];
  return entries
    .map((e) => (lang && e[lang]) || e.en || Object.values(e)[0] || "")
    .filter(Boolean);
}
