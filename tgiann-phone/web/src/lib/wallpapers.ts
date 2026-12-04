import auroraImg from "@/assets/wallpapers/aurora.webp";
import bloomImg from "@/assets/wallpapers/bloom.webp";
import dunesImg from "@/assets/wallpapers/dunes.webp";
import flowImg from "@/assets/wallpapers/flow.webp";
import graphiteImg from "@/assets/wallpapers/graphite.webp";
import lagoonImg from "@/assets/wallpapers/lagoon.webp";
import losSantosImg from "@/assets/wallpapers/lossantos.webp";
import nebulaImg from "@/assets/wallpapers/nebula.webp";
import prismImg from "@/assets/wallpapers/prism.webp";
import silkImg from "@/assets/wallpapers/silk.webp";
import type { WallpaperTone } from "@/lib/wallpaperTone";
import { decodeTgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarCode";
import { renderTgiAvatarPoster } from "@lib-shared/tgiAvatar/tgiAvatarRender";

export type WallpaperDef =
  | { type: "image"; src: string }
  | { type: "css"; bg: string; tone?: WallpaperTone };

/** Wallpaper registry, made for this phone and shipped with the build: theme step previews and the live canvas both read from here. */
export const WALLPAPERS: Record<string, WallpaperDef> = {
  dunes: { type: "image", src: dunesImg },
  aurora: { type: "image", src: auroraImg },
  prism: { type: "image", src: prismImg },
  flow: { type: "image", src: flowImg },
  lossantos: { type: "image", src: losSantosImg },
  bloom: { type: "image", src: bloomImg },
  lagoon: { type: "image", src: lagoonImg },
  silk: { type: "image", src: silkImg },
  nebula: { type: "image", src: nebulaImg },
  graphite: { type: "image", src: graphiteImg },
};

export const DEFAULT_WALLPAPER = "dunes";
/** Id of a gallery photo wallpaper; its url is settings.customWallpaper. */
export const CUSTOM_WALLPAPER = "custom";
/** Id of the TGI Avatar poster wallpaper; drawn from settings.tgiAvatar. */
export const TGI_AVATAR_WALLPAPER = "tgiAvatar";

/** One def per custom url, so effects keyed on the def do not rerun every render. */
const customDefs = new Map<string, WallpaperDef>();

function cachedImage(src: string): WallpaperDef {
  let def = customDefs.get(src);
  if (!def) {
    def = { type: "image", src };
    customDefs.set(src, def);
  }
  return def;
}

export function getWallpaper(id: string, customUrl = "", tgiAvatarCode = ""): WallpaperDef {
  if (id === CUSTOM_WALLPAPER && customUrl) return cachedImage(customUrl);
  if (id === TGI_AVATAR_WALLPAPER) {
    const tgiAvatar = decodeTgiAvatar(tgiAvatarCode);
    if (tgiAvatar) return cachedImage(renderTgiAvatarPoster(tgiAvatar));
  }
  return WALLPAPERS[id] ?? WALLPAPERS[DEFAULT_WALLPAPER];
}
