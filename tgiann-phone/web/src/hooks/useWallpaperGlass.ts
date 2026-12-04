import { useSyncExternalStore } from "react";
import { useAppSelector } from "@/app/hooks";
import { useBlurFx } from "@/hooks/useBlurFx";
import { activeLockOf, homeWallpaperDef, lockWallpaperDef } from "@/lib/lockScreen";
import { getWallpaperGlass, subscribeWallpaperGlass } from "@/lib/wallpaperGlass";

/**
 * Background layers (topmost first) that paint the blurred wallpaper box, for
 * fake-glass surfaces that sit on the static wallpaper only. Null while blur
 * is off or the blurred copy is not rendered yet.
 */
export function useWallpaperGlass(): string[] | null {
  "use no memo";
  const blurFx = useBlurFx();
  const lock = useAppSelector((s) => activeLockOf(s.settings.lockScreens, s.settings.lockScreenId));
  const tgiAvatar = useAppSelector((s) => s.settings.tgiAvatar);
  const unlocked = useAppSelector((s) => s.phone.lockState === "unlocked");
  const def = unlocked ? homeWallpaperDef(lock, tgiAvatar) : lockWallpaperDef(lock, tgiAvatar);
  const glass = useSyncExternalStore(subscribeWallpaperGlass, getWallpaperGlass);
  if (!blurFx) return null;
  if (def.type === "css") return [def.bg];
  if (glass.src !== def.src || !glass.url) return null;
  return [`url("${glass.url}")`];
}
