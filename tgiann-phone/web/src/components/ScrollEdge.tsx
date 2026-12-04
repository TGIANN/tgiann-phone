import type { RefObject } from "react";
import { cn } from "@/lib/utils";

/* ---- Tuning (design units) ---- */
/** Total height of the effect area. */
const EDGE_HEIGHT = 165;
/** Top offset of the inline page title (sits right under the status bar). */
const TITLE_TOP = 65;
/** Dim curve: cosine ease sampled at DIM_STEPS points — no visible edges.
 *  DIM_BIAS > 1 keeps the top denser and pushes the falloff lower. */
const DIM_STEPS = 14;
const DIM_BIAS = 1.7;
const DIM_STOPS: [number, number][] = Array.from(
  { length: DIM_STEPS + 1 },
  (_, i) => {
    const p = i / DIM_STEPS;
    const alpha = (Math.cos(Math.PI * Math.pow(p, DIM_BIAS)) + 1) / 2;
    return [p * 100, alpha];
  },
);

interface ScrollEdgeHeaderProps {
  dimRef: RefObject<HTMLDivElement | null>;
  titleRef: RefObject<HTMLParagraphElement | null>;
  /** Page background color (hex) the dim gradient tints to. */
  bg: string;
  /** Inline title color. */
  color: string;
  title?: string;
  /** Inline title top offset in u units (align with the page's header buttons). */
  titleTop?: number;
  /** Dim height in u units — the full-screen default is too tall inside sheets/cards. */
  height?: number;
  /** Peak dim opacity (0-1). Below 1 the content stays ghost-visible even at the very top. */
  maxAlpha?: number;
  /** Extra classes for the dim layer (e.g. rounded sheet corners). */
  className?: string;
}

/** Progressive blur strips + theme-tinted dim + centered inline page title. */
export function ScrollEdgeHeader({
  dimRef,
  titleRef,
  bg,
  color,
  title,
  titleTop = TITLE_TOP,
  height = EDGE_HEIGHT,
  maxAlpha = 1,
  className,
}: ScrollEdgeHeaderProps) {
  const dim = DIM_STOPS.map(([pos, alpha]) => {
    const hex = Math.round(alpha * maxAlpha * 255)
      .toString(16)
      .padStart(2, "0");
    return `${bg}${hex} ${pos}%`;
  }).join(", ");

  return (
    <>
      <div
        ref={dimRef}
        className={cn("pointer-events-none absolute inset-x-0 top-0 z-10", className)}
        style={{
          opacity: 0,
          height: `calc(var(--u) * ${height})`,
          background: `linear-gradient(180deg, ${dim})`,
        }}
      />
      {title && (
        <p
          ref={titleRef}
          className="pointer-events-none absolute inset-x-0 z-10 text-center text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)] font-semibold transition-opacity duration-200"
          style={{ color, opacity: 0, top: `calc(var(--u) * ${titleTop})` }}
        >
          {title}
        </p>
      )}
    </>
  );
}
