import { memo, type ReactNode } from "react";
import { AppWindow } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { getAppMeta } from "@/lib/apps";
import { selectAppEntry } from "@/store/appsSelectors";
import { APP_GLYPHS } from "@/lib/appGlyphs";
import { cn } from "@/lib/utils";
import { useWallpaperGlass } from "@/hooks/useWallpaperGlass";
import { clearGlassShell, iconPaint, type IconLook, type IconPaint } from "@/components/appIcons/iconPaint";
import { useIconLook } from "@/components/appIcons/useIconLook";
import AppGlyphSvg from "@/components/appIcons/AppGlyphSvg";
import CalendarLiveTile from "@/components/home/tiles/CalendarLiveTile";
import ImageArt from "@/components/appIcons/ImageArt";
import GlyphMaskArt from "@/components/appIcons/GlyphMaskArt";

interface AppIconProps {
  appId: string;
  /** Size (and optional radius override) of the icon box. */
  className?: string;
  /** Icon resting on the bare wallpaper: its background-position into the wallpaper box, for fake glass in the clear looks. */
  glassPos?: string;
}

interface AppIconViewProps extends AppIconProps {
  look: IconLook;
  tint: string;
}

const SHELL = "relative block overflow-hidden rounded-[22.5%] select-none";

function GlassShell({ paint, glassPos, className, children }: { paint: IconPaint; glassPos: string; className?: string; children: ReactNode }) {
  const layers = useWallpaperGlass();
  return (
    <span className={cn(SHELL, className)} style={clearGlassShell(paint, layers, glassPos)}>
      {children}
    </span>
  );
}

function LucideArt({ Icon, color }: { Icon: typeof AppWindow; color: string }) {
  return (
    <span className="absolute inset-0 flex items-center justify-center" style={{ color }}>
      <Icon className="h-auto w-[50%]" strokeWidth={1.6} />
    </span>
  );
}

/** Single-color glyph image (notification-only identities) painted in the look's glyph color through its alpha. */
function MaskArt({ src, color }: { src: string; color: string }) {
  const mask = `url("${src}")`;
  return (
    <span
      className="absolute inset-0 m-auto size-[55%]"
      style={{ backgroundColor: color, WebkitMaskImage: mask, WebkitMaskRepeat: "no-repeat", WebkitMaskPosition: "center", WebkitMaskSize: "contain", maskImage: mask, maskRepeat: "no-repeat", maskPosition: "center", maskSize: "contain" }}
    />
  );
}

function Art({ appId, paint, look, imageUrl, glyphUrl }: { appId: string; paint: IconPaint; look: IconLook; imageUrl?: string; glyphUrl?: string }) {
  if (glyphUrl) return <GlyphMaskArt url={glyphUrl} paint={paint} />;
  if (imageUrl) return <ImageArt url={imageUrl} look={look} paint={paint} fallback={<LucideArt Icon={AppWindow} color={paint.glyph} />} />;
  if (appId === "calendar") return <CalendarLiveTile weekdayColor={paint.weekday} dayColor={paint.day} />;
  const glyph = APP_GLYPHS[appId];
  if (glyph) return <AppGlyphSvg glyph={glyph} color={paint.glyph} gradient={paint.glyphGradient} shadow={paint.glyphShadow} accents={look === "default" ? glyph.colors : undefined} />;
  const meta = getAppMeta(appId);
  if (meta.glyph) return <LucideArt Icon={meta.glyph} color={paint.glyph} />;
  return <MaskArt src={meta.icon} color={paint.glyph} />;
}

/** An app icon in an explicit appearance (previews); `AppIcon` follows the phone setting. */
export const AppIconView = memo(function AppIconView({ appId, className, glassPos, look, tint }: AppIconViewProps) {
  const imageUrl = useAppSelector((s) => selectAppEntry(appId)(s)?.iconUrl);
  const glyphUrl = useAppSelector((s) => selectAppEntry(appId)(s)?.glyphUrl);
  const paint = iconPaint(appId, look, tint);
  const art = <Art appId={appId} paint={paint} look={look} imageUrl={imageUrl} glyphUrl={glyphUrl} />;
  if (glassPos && paint.glassTint) {
    return (
      <GlassShell paint={paint} glassPos={glassPos} className={className}>
        {art}
      </GlassShell>
    );
  }
  return (
    <span className={cn(SHELL, className)} style={paint.shell}>
      {art}
    </span>
  );
});

/** App icon in the phone's icon appearance (Default, Dark, Clear, Tinted); fills the box `className` gives it. */
function AppIcon({ appId, className, glassPos }: AppIconProps) {
  const { look, tint } = useIconLook();
  return <AppIconView appId={appId} className={className} glassPos={glassPos} look={look} tint={tint} />;
}

export default memo(AppIcon);
