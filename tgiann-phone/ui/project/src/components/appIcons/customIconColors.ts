import type { AppIconColors } from "@/lib/appIconColors";
import { getCustomApp } from "@/lib/apps";
import type { PhoneAppEntry } from "@/types/apps";
import { luminance, mixHex } from "@/components/appIcons/iconColor";

const cache = new WeakMap<PhoneAppEntry, AppIconColors>();

/** Icon colors of a custom app that sent a glyph: its background stops, white glyph, its accent in the Dark look. */
export function customIconColors(appId: string): AppIconColors | undefined {
  const entry = getCustomApp(appId);
  const colors = entry?.glyphUrl ? entry.iconColors : undefined;
  if (!entry || !colors) return undefined;
  let result = cache.get(entry);
  if (!result) {
    const stops = colors.background;
    const bg =
      stops.length === 1
        ? stops[0]
        : `linear-gradient(180deg, ${stops.map((c, i) => `${c} ${Math.round((i / (stops.length - 1)) * 100)}%`).join(", ")})`;
    const accent = colors.accent ?? [...stops].sort((a, b) => luminance(b) - luminance(a))[0];
    result = {
      bg,
      glyph: "#FFFFFF",
      glyphBottom: "#F4F5F7",
      shadow: "rgba(0,0,0,0.2)",
      accentTop: mixHex(accent, "#FFFFFF", 0.35),
      accent,
    };
    cache.set(entry, result);
  }
  return result;
}
