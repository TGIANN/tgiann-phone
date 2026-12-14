const FOLD: Record<string, string> = { ç: "c", Ç: "c", ğ: "g", Ğ: "g", ı: "i", I: "i", İ: "i", ö: "o", Ö: "o", ş: "s", Ş: "s", ü: "u", Ü: "u" };

/** Lowercase ASCII copy with the same length, so match indexes line up with the original text. */
const fold = (text: string) => text.replace(/[çÇğĞıIİöÖşŞüÜ]/g, (c) => FOLD[c]).toLowerCase();

const STRONG = /\b(?:code[sd]?|kod\w*|verif\w*|dogrula\w*|otp|pin|passcode|one[- ]time|tek kullanimlik|2fa|two[- ]factor|iki adimli|security|guvenlik)\b/g;
const WEAK = /\b(?:password|sifre\w*|reset|sifirla\w*|log ?in|sign ?in|giris|confirm\w*|onay\w*|auth\w*|activation|aktivasyon)\b/g;
const NOT_A_CODE = /\b(?:postal|zip|posta|area|alan|country|ulke|promo|discount|indirim|kupon|coupon|order|siparis|invoice|fatura|tracking|takip|account|hesap|iban|ref\w*|ticket|customer|musteri)[ \t#:.-]{0,3}(?:(?:code|kod\w*|no|number|numara\w*)[ \t#:.-]{0,3})?$/;
const UNIT_AFTER = /^\s?(?:%|\$|€|£|₺|¥|tl\b|try\b|usd\b|eur\b|gbp\b|dollars?\b|lira\b|euros?\b|min\w*|dk\b|dakika\w*|sec\w*|sn\b|saniye\w*|hours?\b|hrs?\b|saat\w*|days?\b|gun\w*|km\b|kg\b|m\b|mph\b|x\b|pts?\b|puan\w*)/;
const CURRENCY_BEFORE = /(?:[$€£₺¥]|\b(?:tl|usd|eur|gbp|try))\s?$/;
const CANDIDATE = /(?<!\d)(\d{3})[- ](\d{3})(?!\d)|(?<!\d)(\d{4,8})(?!\d)/g;
const MAX_DISTANCE = 140;

interface Hit {
  start: number;
  end: number;
  weight: number;
}

function keywordHits(folded: string): Hit[] {
  const hits: Hit[] = [];
  for (const [re, weight] of [
    [STRONG, 1],
    [WEAK, 2],
  ] as const) {
    for (const m of folded.matchAll(re)) hits.push({ start: m.index, end: m.index + m[0].length, weight });
  }
  return hits;
}

/** A number that belongs to an amount, a phone number, a date, a time or an id rather than standing alone. */
function isPartOfSomethingElse(text: string, folded: string, start: number, end: number): boolean {
  const before = text.slice(Math.max(0, start - 2), start);
  const after = text.slice(end, end + 2);
  if (/[+(#@/]$/.test(before) || /^[)%]/.test(after)) return true;
  if (/\d[-.,:/ ]$/.test(before)) return true;
  if (/^[-.,:/][\d]/.test(after) || /^ \d/.test(after)) return true;
  if (/[a-z]$/.test(folded.slice(start - 1, start)) || /^[a-z]/.test(folded.slice(end, end + 1))) return true;
  if (CURRENCY_BEFORE.test(folded.slice(Math.max(0, start - 5), start))) return true;
  if (UNIT_AFTER.test(folded.slice(end, end + 12))) return true;
  return NOT_A_CODE.test(folded.slice(Math.max(0, start - 24), start));
}

/** Does the text read like a sign-in / verification message at all (keyword in EN or TR)? */
export function looksLikeVerification(text: string): boolean {
  return keywordHits(fold(text)).length > 0;
}

/**
 * The one-time code in a message or mail, or null.
 * 4-8 digits (or "123-456" / "123 456"), in a text with a verification keyword; amounts, phone numbers,
 * dates, times and ids are skipped, and the candidate closest to a keyword wins (a keyword before it counts more).
 */
export function extractCode(text: string): string | null {
  if (!text) return null;
  const folded = fold(text);
  const hits = keywordHits(folded);
  if (!hits.length) return null;

  let best: { code: string; score: number } | null = null;
  for (const m of text.matchAll(CANDIDATE)) {
    const start = m.index;
    const end = start + m[0].length;
    if (isPartOfSomethingElse(text, folded, start, end)) continue;
    const code = m[3] ?? `${m[1]}${m[2]}`;
    let score = Infinity;
    for (const hit of hits) {
      const distance = hit.end <= start ? start - hit.end : hit.start >= end ? (hit.start - end) * 1.5 : Infinity;
      score = Math.min(score, distance * hit.weight);
    }
    if (/^(?:19|20)\d\d$/.test(code)) score += MAX_DISTANCE;
    if (score > MAX_DISTANCE * 2) continue;
    if (!best || score < best.score) best = { code, score };
  }
  return best?.code ?? null;
}
