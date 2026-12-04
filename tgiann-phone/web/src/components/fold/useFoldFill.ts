import { useAppSelector } from "@/app/hooks";
import { useWallpaperGlass } from "@/hooks/useWallpaperGlass";
import { glassFill } from "@/lib/wallpaperGlass";

/** What the swinging half shows where the live screen cannot reach: blurred wallpaper, or a dark fill over an app. */
export function useFoldFill() {
  const inApp = useAppSelector((s) => s.phone.activeApp !== null);
  const glass = useWallpaperGlass();
  return glassFill(inApp ? null : glass, "rgba(0,0,0,0.1)", "#111", "0 0");
}
