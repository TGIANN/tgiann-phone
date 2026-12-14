import type { CSSProperties } from "react";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";
import { cn } from "@/lib/utils";
import { useBlurFx } from "@/hooks/useBlurFx";
import { useWallpaperGlass } from "@/hooks/useWallpaperGlass";
import { glassFill } from "@/lib/wallpaperGlass";
import { TgiGlass } from "@/components/glass/TgiGlass";

interface FolderVisualProps {
  apps: string[];
  /** Rendered edge length in screen units (the preview grid scales with it). */
  size?: number;
  /** Plate resting on the bare wallpaper: its background-position into the wallpaper box (fake glass instead of backdrop-blur). */
  glassPos?: string;
  className?: string;
}

const RIM =
  "inset 0 0 0 calc(var(--u)*0.5) rgba(255,255,255,0.28), inset 0 calc(var(--u)*1) 0 rgba(255,255,255,0.3)";
const TINT = "rgba(255,255,255,0.2)";
const SOLID = "rgba(190,196,210,0.38)";

/** Folder icon: glass plate with a 3x3 preview of the first nine apps. */
export default function FolderVisual({
  apps,
  size = 60,
  glassPos,
  className,
}: FolderVisualProps) {
  const blurFx = useBlurFx();
  const glass = useWallpaperGlass();
  const k = size / 60;
  const liveBlur = !glassPos && blurFx;
  const style = {
    padding: `calc(var(--u) * ${8 * k})`,
    gap: `calc(var(--u) * ${3.5 * k})`,
    borderRadius: `calc(var(--u) * ${13.5 * k})`,
    boxShadow: RIM,
    gridTemplateColumns: `repeat(3, calc(var(--u) * ${12.33 * k}))`,
    ...(glassPos
      ? glassFill(glass, TINT, SOLID, glassPos)
      : { backgroundColor: liveBlur ? TINT : SOLID }),
    ...(liveBlur ? { "--bb-r": `calc(var(--u) * ${13.5 * k})` } : null),
  } as CSSProperties;

  return (
    <TgiGlass
      as="span"
      blur={20}
      enabled={liveBlur}
      className={cn("grid content-start", className)}
      style={{
        ...style,
        width: `calc(var(--u) * ${size})`,
        height: `calc(var(--u) * ${size})`,
      }}
    >
      {apps.slice(0, 9).map((id) => (
        <AppTileVisual key={id} appId={id} className="aspect-square w-full" />
      ))}
    </TgiGlass>
  );
}
