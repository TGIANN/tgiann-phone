/* TGI Avatar as a short text code that fits the 255 character avatar url: "avatar:1:" + ten dot separated fields
   (hair, hair color, skin, eyes, eyebrows, mouth, glasses, earrings, features, background). It travels wherever an
   avatar url does and every phone draws it locally. Parts are DiceBear "adventurer" variants. */

export const TGI_AVATAR_PREFIX = "avatar:1:";

const range = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => `${prefix}${String(i + 1).padStart(2, "0")}`);

export const HAIRS = [...range("short", 19), ...range("long", 26)];
export const EYES = range("variant", 26);
export const EYEBROWS = range("variant", 15);
export const MOUTHS = range("variant", 30);
export const GLASSES = range("variant", 5);
export const EARRINGS = range("variant", 6);
export const FEATURES = ["blush", "freckles", "birthmark", "mustache"] as const;
export type TgiAvatarFeature = (typeof FEATURES)[number];

export const SKIN_COLORS = ["ffdbc4", "f7d0b0", "f2d3b1", "eac39c", "e0ac69", "ecad80", "c68642", "9e5622", "8d5524", "763900"];
export const HAIR_COLORS = ["0e0e0e", "2c1b10", "562306", "6a4e35", "796a45", "ac6511", "cb6820", "ab2a18", "b9a05f", "e5d7a3", "afafaf", "f5f5f5", "dba3be", "592454", "3e7bd6", "3eac2c", "85c2c6"];
export const BG_COLORS = ["c0e8ff", "b6e3c8", "ffd6a5", "ffc8dd", "d9c8ff", "fdffb6", "e9eef5", "2c2f36", "ff9f9f", "9fd5ff"];

export interface TgiAvatar {
  /** null = bald. */
  hair: string | null;
  hairColor: string;
  skin: string;
  eyes: string;
  eyebrows: string;
  mouth: string;
  glasses: string | null;
  earrings: string | null;
  /** One face feature (DiceBear draws a single one). */
  feature: TgiAvatarFeature | null;
  /** null = transparent (stickers). */
  bg: string | null;
}

export const DEFAULT_TGI_AVATAR: TgiAvatar = {
  hair: "short05",
  hairColor: "2c1b10",
  skin: "f2d3b1",
  eyes: "variant01",
  eyebrows: "variant10",
  mouth: "variant01",
  glasses: null,
  earrings: null,
  feature: null,
  bg: "c0e8ff",
};

const FEATURE_LETTER: Record<TgiAvatarFeature, string> = { blush: "b", freckles: "f", birthmark: "d", mustache: "m" };
const HEX = /^[0-9a-f]{6}$/;

const shortPart = (value: string | null) => (value === null ? "-" : value.replace(/^short/, "s").replace(/^long/, "l").replace(/^variant/, ""));

function longPart(value: string, kind: "hair" | "variant", list: string[]): string | null {
  if (value === "-") return null;
  const full = kind === "hair" ? value.replace(/^s(?=\d)/, "short").replace(/^l(?=\d)/, "long") : `variant${value}`;
  return list.includes(full) ? full : null;
}

export const isTgiAvatarCode = (value: unknown): value is string => typeof value === "string" && value.startsWith(TGI_AVATAR_PREFIX);

export function encodeTgiAvatar(m: TgiAvatar): string {
  const feature = m.feature ? FEATURE_LETTER[m.feature] : "-";
  return TGI_AVATAR_PREFIX + [shortPart(m.hair), m.hairColor, m.skin, shortPart(m.eyes), shortPart(m.eyebrows), shortPart(m.mouth), shortPart(m.glasses), shortPart(m.earrings), feature, m.bg ?? "-"].join(".");
}

/** Parses a code; unknown or broken parts fall back to the default look so a code never fails to draw. */
export function decodeTgiAvatar(code: string): TgiAvatar | null {
  if (!isTgiAvatarCode(code)) return null;
  const p = code.slice(TGI_AVATAR_PREFIX.length).split(".");
  if (p.length !== 10) return null;
  const color = (value: string, fallback: string) => (HEX.test(value) ? value : fallback);
  return {
    hair: p[0] === "-" ? null : (longPart(p[0], "hair", HAIRS) ?? DEFAULT_TGI_AVATAR.hair),
    hairColor: color(p[1], DEFAULT_TGI_AVATAR.hairColor),
    skin: color(p[2], DEFAULT_TGI_AVATAR.skin),
    eyes: longPart(p[3], "variant", EYES) ?? DEFAULT_TGI_AVATAR.eyes,
    eyebrows: longPart(p[4], "variant", EYEBROWS) ?? DEFAULT_TGI_AVATAR.eyebrows,
    mouth: longPart(p[5], "variant", MOUTHS) ?? DEFAULT_TGI_AVATAR.mouth,
    glasses: longPart(p[6], "variant", GLASSES),
    earrings: longPart(p[7], "variant", EARRINGS),
    feature: FEATURES.find((f) => p[8][0] === FEATURE_LETTER[f]) ?? null,
    bg: p[9] === "-" ? null : color(p[9], DEFAULT_TGI_AVATAR.bg as string),
  };
}

/** Faces for TGI Avatar stickers: eyes and mouth (and eyebrows where the mood needs them) laid over a TGI Avatar. */
export const EXPRESSIONS: { id: string; eyes: string; mouth: string; eyebrows?: string }[] = [
  { id: "happy", eyes: "variant19", mouth: "variant23" },
  { id: "laugh", eyes: "variant19", mouth: "variant25" },
  { id: "wink", eyes: "variant22", mouth: "variant05" },
  { id: "kiss", eyes: "variant20", mouth: "variant17" },
  { id: "love", eyes: "variant23", mouth: "variant24" },
  { id: "surprised", eyes: "variant26", mouth: "variant15" },
  { id: "sad", eyes: "variant15", mouth: "variant04", eyebrows: "variant03" },
  { id: "angry", eyes: "variant17", mouth: "variant14", eyebrows: "variant02" },
  { id: "silly", eyes: "variant24", mouth: "variant16" },
  { id: "smug", eyes: "variant16", mouth: "variant02" },
  { id: "sleepy", eyes: "variant20", mouth: "variant18" },
  { id: "dizzy", eyes: "variant08", mouth: "variant10" },
];

/** Sticker code of a TGI Avatar with an expression: no background circle. */
export const stickerOf = (m: TgiAvatar, expression: (typeof EXPRESSIONS)[number]): TgiAvatar => ({
  ...m,
  eyes: expression.eyes,
  mouth: expression.mouth,
  eyebrows: expression.eyebrows ?? m.eyebrows,
  bg: null,
});

const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export function randomTgiAvatar(): TgiAvatar {
  return {
    hair: Math.random() < 0.05 ? null : pick(HAIRS),
    hairColor: pick(HAIR_COLORS),
    skin: pick(SKIN_COLORS),
    eyes: pick(EYES),
    eyebrows: pick(EYEBROWS),
    mouth: pick(MOUTHS),
    glasses: Math.random() < 0.25 ? pick(GLASSES) : null,
    earrings: Math.random() < 0.25 ? pick(EARRINGS) : null,
    feature: Math.random() < 0.3 ? pick(FEATURES) : null,
    bg: pick(BG_COLORS),
  };
}
