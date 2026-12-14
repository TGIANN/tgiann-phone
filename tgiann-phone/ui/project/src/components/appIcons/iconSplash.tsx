import { memo, type CSSProperties } from "react";
import type { LaunchMotion } from "@/components/launchMotion";
import { useLaunchLayer } from "@/components/useLaunchLayer";
import { AppWindow } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { getAppMeta } from "@/lib/apps";
import { selectAppEntry } from "@/store/appsSelectors";
import { APP_GLYPHS } from "@/lib/appGlyphs";
import {
  iconPaint,
  type IconLook,
  type IconPaint,
} from "@/components/appIcons/iconPaint";
import { useIconLook } from "@/components/appIcons/useIconLook";
import AppGlyphSvg from "@/components/appIcons/AppGlyphSvg";
import CalendarLiveTile from "@/components/home/tiles/CalendarLiveTile";
import ImageArt from "@/components/appIcons/ImageArt";
import { useIconImage } from "@/components/appIcons/iconImage";
import GlyphMaskArt from "@/components/appIcons/GlyphMaskArt";

/** Opaque ground under the translucent clear shells, so the home screen never shows through the splash. */
const GROUND: Partial<Record<IconLook, string>> = {
  "clear-light": "#686C72",
  "clear-dark": "#161513",
};

function splashFill(shell: CSSProperties, look: IconLook): CSSProperties {
  const ground = GROUND[look];
  if (!ground)
    return {
      backgroundColor: shell.backgroundColor,
      backgroundImage: shell.backgroundImage,
    };
  const color = shell.backgroundColor
    ? `linear-gradient(${shell.backgroundColor}, ${shell.backgroundColor})`
    : null;
  const layers = [shell.backgroundImage, color].filter(Boolean).join(", ");
  return { backgroundColor: ground, backgroundImage: layers || undefined };
}

function SplashArt({
  appId,
  paint,
  look,
  imageUrl,
  glyphUrl,
}: {
  appId: string;
  paint: IconPaint;
  look: IconLook;
  imageUrl?: string;
  glyphUrl?: string;
}) {
  if (glyphUrl) return <GlyphMaskArt url={glyphUrl} paint={paint} />;
  if (imageUrl) {
    const fallback = (
      <span
        className="absolute inset-0 flex items-center justify-center"
        style={{ color: paint.glyph }}
      >
        <AppWindow className="h-auto w-[50%]" strokeWidth={1.6} />
      </span>
    );
    return (
      <span className="absolute inset-0 overflow-hidden rounded-[22.5%]">
        <ImageArt
          url={imageUrl}
          look={look}
          paint={paint}
          fallback={fallback}
          splash
        />
      </span>
    );
  }
  if (appId === "calendar")
    return (
      <CalendarLiveTile weekdayColor={paint.weekday} dayColor={paint.day} />
    );
  const glyph = APP_GLYPHS[appId];
  if (glyph)
    return (
      <AppGlyphSvg
        glyph={glyph}
        color={paint.glyph}
        gradient={paint.glyphGradient}
        shadow={paint.glyphShadow}
        accents={look === "default" ? glyph.colors : undefined}
      />
    );
  const meta = getAppMeta(appId);
  const Lucide = meta.glyph;
  if (Lucide) {
    return (
      <span
        className="absolute inset-0 flex items-center justify-center"
        style={{ color: paint.glyph }}
      >
        <Lucide className="h-auto w-[50%]" strokeWidth={1.6} />
      </span>
    );
  }
  return (
    <span className="absolute inset-0 flex items-center justify-center">
      <img
        src={meta.icon}
        alt=""
        className="h-auto w-[55%] select-none"
        draggable={false}
      />
    </span>
  );
}

interface IconSplashProps {
  appId: string;
  /** Glyph box edge in screen units at scale 1. */
  glyphBox: number;
  /** Launch window motion: fades the splash with the app reveal (hidden once covered), stretches the fill to the visible band and counter-scales the glyph. */
  motion: LaunchMotion;
}

/**
 * Launch splash: the app icon's fill stretched over the window with its glyph centered.
 * The fill is a 390u square scaled vertically, so the gradient matches the icon exactly while the window is icon-sized.
 */
function IconSplash({ appId, glyphBox, motion }: IconSplashProps) {
  const splashRef = useLaunchLayer(motion, "splash");
  const fillRef = useLaunchLayer(motion, "fill");
  const glyphRef = useLaunchLayer(motion, "glyph");
  const { look, tint } = useIconLook();
  const imageUrl = useAppSelector((s) => selectAppEntry(appId)(s)?.iconUrl);
  const glyphUrl = useAppSelector((s) => selectAppEntry(appId)(s)?.glyphUrl);
  const drawable =
    appId === "calendar" ||
    !!glyphUrl ||
    !!imageUrl ||
    !!APP_GLYPHS[appId] ||
    !!getAppMeta(appId).glyph;
  const effective = drawable ? look : "default";
  const paint = iconPaint(appId, effective, tint);
  const mean = useIconImage(
    imageUrl && !glyphUrl && effective === "default" ? imageUrl : undefined,
  ).mean;
  const fill = mean
    ? { backgroundColor: mean }
    : splashFill(paint.shell, effective);
  const box = `calc(var(--u)*${glyphBox})`;

  return (
    <div
      ref={splashRef}
      className="pointer-events-none absolute inset-0"
      aria-hidden="true"
    >
      <div
        ref={fillRef}
        className="absolute inset-x-0 top-[calc(var(--u)*227)] h-[calc(var(--u)*390)]"
        style={fill}
      />
      <div
        ref={glyphRef}
        className="absolute inset-0 m-auto"
        style={{ width: box, height: box }}
      >
        <SplashArt
          appId={appId}
          paint={paint}
          look={effective}
          imageUrl={imageUrl}
          glyphUrl={glyphUrl}
        />
      </div>
    </div>
  );
}

export default memo(IconSplash);
