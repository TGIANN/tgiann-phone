/** Colours an app hands to the shared list kit (InsetGroup / InsetCard / ListRow). */
export interface ListTheme {
  card: string;
  text: string;
  muted: string;
  divider: string;
  /** Row hover / keyboard focus tint; rows get no hover fill without it. */
  hover?: string;
  danger: string;
}

/** Sizes in u; strings are raw CSS values. */
export interface ListMetrics {
  caption: { size: number; leading: string; gap: number; padX: number; tracking?: string; uppercase: boolean };
  /** `clip` rounds child content (hover fills); off when cards host overflowing popovers. */
  card: { radius: number; padX: number; clip: boolean; shadow?: string };
  row: {
    padX: number;
    /** Single-line height; `fixed` pins it, otherwise it is a minimum with `padY`. */
    height: number;
    fixed: boolean;
    /** Minimum height once a description is shown. */
    heightDesc: number;
    padY: number;
    gap: number;
    press: "scale" | "opacity";
  };
  icon: { size: number; glyph: number; stroke: number };
  title: { size: number; leading: string };
  /** `lines` 0 wraps freely, 1 truncates, 2 clamps. */
  desc: { size: number; leading: string; gap: number; lines: 0 | 1 | 2 };
  value: { size: number; leading?: string; max?: string; tabular: boolean };
  chevron: number;
}

/** Social apps: rows carry their own padding and hover, hairlines sit between rows. */
export const LIST_INSET: ListMetrics = {
  caption: { size: 13, leading: "calc(var(--u) * 16)", gap: 7, padX: 16, tracking: "0.02em", uppercase: true },
  card: { radius: 20, padX: 0, clip: true },
  row: { padX: 14, height: 52, fixed: false, heightDesc: 52, padY: 8, gap: 12, press: "scale" },
  icon: { size: 30, glyph: 17, stroke: 2.2 },
  title: { size: 15, leading: "calc(var(--u) * 20)" },
  desc: { size: 14, leading: "calc(var(--u) * 19)", gap: 2, lines: 2 },
  value: { size: 14, leading: "calc(var(--u) * 19)", tabular: false },
  chevron: 18,
};

/** Dense finance cards (bank, billing): padded card, rows draw their own hairline. */
export const LIST_COMPACT: ListMetrics = {
  caption: { size: 12, leading: "1", gap: 8, padX: 4, tracking: "0.04em", uppercase: true },
  card: { radius: 14, padX: 14, clip: true },
  row: { padX: 0, height: 52, fixed: true, heightDesc: 60, padY: 10, gap: 12, press: "opacity" },
  icon: { size: 34, glyph: 17, stroke: 2 },
  title: { size: 15, leading: "1.3" },
  desc: { size: 12, leading: "1.3", gap: 4, lines: 1 },
  value: { size: 13, leading: "1.3", max: "45%", tabular: true },
  chevron: 16,
};

/** System settings: larger chips and rows, sentence-case captions. */
export const LIST_ROOMY: ListMetrics = {
  caption: { size: 13, leading: "calc(var(--u) * 18)", gap: 10, padX: 0, uppercase: false },
  card: { radius: 12, padX: 16, clip: false, shadow: "0 calc(var(--u)*4) calc(var(--u)*12) rgba(0,0,0,0.04)" },
  row: { padX: 0, height: 56, fixed: true, heightDesc: 64, padY: 10, gap: 12, press: "opacity" },
  icon: { size: 40, glyph: 20, stroke: 2 },
  title: { size: 15, leading: "calc(var(--u) * 20)" },
  desc: { size: 11, leading: "calc(var(--u) * 15)", gap: 0, lines: 0 },
  value: { size: 13, max: "calc(var(--u) * 140)", tabular: false },
  chevron: 18,
};

export const u = (n: number) => `calc(var(--u) * ${n})`;
