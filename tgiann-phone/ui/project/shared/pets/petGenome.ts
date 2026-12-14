/* Petto pets: the genome of a pet (what it looks like), random pets, inherited babies and the short code the
   server stores. Framework free: tgiann-phone-apps (Petto) and tgiann-phone (TGI Pulse) both draw from it. */

export const SPECIES = ["bunny", "cat", "bear", "pup", "chick", "frog", "hamster", "fox"] as const;
export type Species = (typeof SPECIES)[number];

export const PATTERNS = ["none", "belly", "spots", "stripes", "patch"] as const;
export type Pattern = (typeof PATTERNS)[number];

export const EYES = ["dot", "bean", "sparkle", "button"] as const;
export type EyeStyle = (typeof EYES)[number];

export const MUTATIONS = ["none", "rainbow", "galaxy", "golden"] as const;
export type Mutation = (typeof MUTATIONS)[number];

export interface PetGenome {
  species: Species;
  /** Body color, hex without "#". */
  body: string;
  /** Inner ears, patterns, tail tip. */
  accent: string;
  pattern: Pattern;
  eyes: EyeStyle;
  mutation: Mutation;
  /** Places the spots and small details. */
  seed: number;
}

/** Soft body colors; the darker ones keep their line art readable. */
export const BODY_COLORS = [
  "fff6ec", "ffffff", "ffd9c2", "ffd1dc", "fff0b3", "cdf3e2", "cfe6ff", "e3d5ff", "e8c39e", "dedad6", "f6c7a8", "c9ecf2",
];
export const ACCENT_COLORS = ["ffb3c6", "ffc89e", "f7a8a8", "b8e0c8", "a9cdf5", "c9b6f2", "f2d27a", "c79a77", "9fd8d0", "f4a6d0"];

/** Seeded random in [0, 1) (mulberry32). */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T>(list: readonly T[], r: () => number) => list[Math.floor(r() * list.length) % list.length];

/** A brand new pet. `mutationChance` 0..1 (very rare by default). */
export function randomGenome(seed: number, mutationChance = 0.01): PetGenome {
  const r = seeded(seed);
  const rare = r() < mutationChance;
  return {
    species: pick(SPECIES, r),
    body: pick(BODY_COLORS, r),
    accent: pick(ACCENT_COLORS, r),
    pattern: r() < 0.3 ? "none" : pick(PATTERNS, r),
    eyes: pick(EYES, r),
    mutation: rare ? pick(MUTATIONS.slice(1), r) : "none",
    seed: Math.floor(r() * 1e9),
  };
}

const hexToRgb = (hex: string) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgbToHex = (rgb: number[]) => rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");

/** Color between two parents, a little off either one. */
function blend(a: string, b: string, r: () => number) {
  const t = 0.3 + r() * 0.4;
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return rgbToHex(x.map((v, i) => v + (y[i] - v) * t + (r() - 0.5) * 18));
}

/** A baby: species, eyes and pattern from one parent each, colors mixed, a rare mutation (more likely when a parent
 *  has one). */
export function childGenome(mother: PetGenome, father: PetGenome, seed: number, mutationChance = 0.03): PetGenome {
  const r = seeded(seed);
  const either = <T>(a: T, b: T) => (r() < 0.5 ? a : b);
  const inherited = mother.mutation !== "none" || father.mutation !== "none";
  let mutation: Mutation = "none";
  if (inherited && r() < 0.3) mutation = either(mother.mutation, father.mutation);
  if (mutation === "none" && r() < mutationChance) mutation = pick(MUTATIONS.slice(1), r);
  return {
    species: either(mother.species, father.species),
    body: blend(mother.body, father.body, r),
    accent: either(mother.accent, father.accent),
    pattern: r() < 0.08 ? pick(PATTERNS, r) : either(mother.pattern, father.pattern),
    eyes: either(mother.eyes, father.eyes),
    mutation,
    seed: Math.floor(r() * 1e9),
  };
}

const HEX = /^[0-9a-f]{6}$/;

/** "p1|bunny|ffd1dc|ffb3c6|spots|dot|none|12345" */
export function encodeGenome(g: PetGenome): string {
  return ["p1", g.species, g.body, g.accent, g.pattern, g.eyes, g.mutation, String(g.seed >>> 0)].join("|");
}

export function decodeGenome(code: unknown): PetGenome | null {
  if (typeof code !== "string") return null;
  const [v, species, body, accent, pattern, eyes, mutation, seed] = code.split("|");
  if (v !== "p1") return null;
  if (!SPECIES.includes(species as Species) || !PATTERNS.includes(pattern as Pattern) || !EYES.includes(eyes as EyeStyle)) return null;
  if (!MUTATIONS.includes(mutation as Mutation) || !HEX.test(body ?? "") || !HEX.test(accent ?? "")) return null;
  const n = Number(seed);
  if (!Number.isFinite(n)) return null;
  return { species: species as Species, body, accent, pattern: pattern as Pattern, eyes: eyes as EyeStyle, mutation: mutation as Mutation, seed: n >>> 0 };
}
