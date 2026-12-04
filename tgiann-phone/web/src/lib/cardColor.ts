export interface CardTheme {
  base: string;
  glow: string;
  text: string;
}

const AUTO_TYPES = new Set(["job", "gang", "ownable"]);

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash;
}

function hslToHex(h: number, s: number, l: number) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n) || full.length !== 6) return null;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function mix(hex: string, target: number, amount: number) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const ch = (v: number) => Math.round(v + (target - v) * amount).toString(16).padStart(2, "0");
  return `#${ch(rgb.r)}${ch(rgb.g)}${ch(rgb.b)}`;
}

function luminance(hex: string) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 1;
  return (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
}

/** Custom card palette, or null for the default Fleeca art. Job / gang / business cards without a configured color get a stable one from their name. */
export function getCardTheme(account: { type?: string; cardColor?: string | null; name?: string | null; owner?: string | null }): CardTheme | null {
  let base = account.cardColor && hexToRgb(account.cardColor) ? account.cardColor : undefined;
  if (!base && account.type && AUTO_TYPES.has(account.type)) {
    const seed = account.name || account.owner || account.type;
    base = hslToHex(hashString(seed) % 360, 68, 56);
  }
  if (!base) return null;
  const light = luminance(base) > 0.5;
  return {
    base,
    glow: mix(base, light ? 0 : 255, 0.18),
    text: light ? "#141414" : "#F5F5F5",
  };
}
