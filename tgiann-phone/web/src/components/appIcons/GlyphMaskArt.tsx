import { memo, type CSSProperties } from "react";
import type { IconPaint } from "@/components/appIcons/iconPaint";

/** Glyph offset of the soft shadow, as a share of the icon box. */
const SHADOW_DY = "1.4%";

const maskOf = (url: string): CSSProperties => {
  const mask = `url("${url}")`;
  return {
    WebkitMaskImage: mask,
    WebkitMaskRepeat: "no-repeat",
    WebkitMaskSize: "100% 100%",
    maskImage: mask,
    maskRepeat: "no-repeat",
    maskSize: "100% 100%",
  };
};

/** Custom app glyph (white on transparent) painted with the look's glyph colors, like the built-in glyphs. */
function GlyphMaskArt({ url, paint }: { url: string; paint: IconPaint }) {
  const fill = paint.glyphGradient
    ? { backgroundImage: `linear-gradient(180deg, ${paint.glyphGradient[0]} 0%, ${paint.glyphGradient[1]} 100%)` }
    : { backgroundColor: paint.glyph };
  return (
    <>
      {paint.glyphShadow && (
        <span className="absolute inset-0" style={{ ...maskOf(url), backgroundColor: paint.glyphShadow, transform: `translateY(${SHADOW_DY})` }} />
      )}
      <span className="absolute inset-0" style={{ ...maskOf(url), ...fill }} />
    </>
  );
}

export default memo(GlyphMaskArt);
