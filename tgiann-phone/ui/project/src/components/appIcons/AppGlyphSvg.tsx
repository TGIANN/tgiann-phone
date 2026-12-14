import { memo, useId } from "react";
import type { AppGlyph } from "@/lib/appGlyphs";
import { GLYPH_SHADOW_DY } from "@/lib/appIconColors";

interface AppGlyphSvgProps {
  glyph: AppGlyph;
  color: string;
  /** Top and bottom fill of the glyph; `color` is used when absent. */
  gradient?: readonly [string, string];
  /** Soft shadow: an offset copy of the glyph path under it (no filters). */
  shadow?: string;
  /** Fixed color per path (null = the glyph paint), the glyph's `colors` in the Default look. */
  accents?: readonly (string | null)[];
}

/** App glyph filling its icon box, with the optional gradient fill and shadow copy from `IconPaint`. */
function AppGlyphSvg({ glyph, color, gradient, shadow, accents }: AppGlyphSvgProps) {
  const id = `ig${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const paths = glyph.paths.map((d, i) => <path key={i} d={d} fillRule="evenodd" />);
  return (
    <svg viewBox={glyph.viewBox} className="absolute inset-0 block size-full" style={{ color }} aria-hidden="true">
      {gradient && (
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={gradient[0]} />
            <stop offset="1" stopColor={gradient[1]} />
          </linearGradient>
        </defs>
      )}
      {shadow && (
        <g fill={shadow} transform={`translate(0 ${GLYPH_SHADOW_DY})`}>
          {paths}
        </g>
      )}
      {accents ? (
        glyph.paths.map((d, i) => <path key={i} d={d} fillRule="evenodd" fill={accents[i] ?? (gradient ? `url(#${id})` : "currentColor")} />)
      ) : (
        <g fill={gradient ? `url(#${id})` : "currentColor"}>{paths}</g>
      )}
    </svg>
  );
}

export default memo(AppGlyphSvg);
