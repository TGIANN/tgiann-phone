import type { CSSProperties, ReactNode } from "react";
import RemoteImage from "@/components/RemoteImage";
import { mixHex } from "@/components/appIcons/iconColor";
import { useIconImage } from "@/components/appIcons/iconImage";
import type { IconLook, IconPaint } from "@/components/appIcons/iconPaint";

interface ImageArtProps {
  url: string;
  look: IconLook;
  paint: IconPaint;
  /** Shown when the url is broken. */
  fallback: ReactNode;
  /** Launch splash: animated layer, never a CSS filter. */
  splash?: boolean;
}

const IMG = "absolute inset-0 size-full object-cover select-none";

/** Shadow and highlight ends of the monochrome ramp per look; null keeps the image's colors. */
function rampOf(look: IconLook, paint: IconPaint): [string, string] | null {
  if (look === "tinted-light" || look === "tinted-dark") return [mixHex(paint.glyph, "#000000", 0.82), paint.glyph];
  if (look === "clear-light") return ["#3C3F44", paint.glyph];
  if (look === "clear-dark") return ["#101012", paint.glyph];
  return null;
}

/**
 * A custom app's image icon filling its shell in every look: Default full-bleed, Dark dimmed,
 * Tinted and Clear as a precomputed monochrome copy (CSS grayscale only as the small static
 * fallback for images without CORS). Sheen and rim sit on top like on drawn glyphs.
 */
export default function ImageArt({ url, look, paint, fallback, splash = false }: ImageArtProps) {
  const ramp = rampOf(look, paint);
  const image = useIconImage(ramp ? url : undefined, ramp?.[0], ramp?.[1]);
  const clear = look === "clear-light" || look === "clear-dark";
  let src = url;
  const style: CSSProperties = clear ? { opacity: 0.85 } : {};
  if (ramp && image.ramped) src = image.ramped;
  else if (ramp && !splash) style.filter = "grayscale(1)";

  return (
    <>
      <RemoteImage src={src} className={IMG} style={style} fallback={fallback} />
      {look === "dark" && <span className="pointer-events-none absolute inset-0 bg-[rgba(0,0,0,0.28)]" />}
      <span className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ backgroundImage: paint.sheen ?? undefined, boxShadow: paint.rim }} />
    </>
  );
}
