import { memo, useEffect, useState, type CSSProperties } from "react";
import RemoteImage from "@/components/RemoteImage";
import { cn } from "@/lib/utils";
import {
  blipImage,
  glyphOn,
  isImageIcon,
  placeFill,
} from "@/lib/maps/placeIcons";
import PlaceGlyph from "@/components/apps/maps/map/PlaceGlyph";
import Tooltip from "@/components/Tooltip";

/** Blip sprites by url: loaded, failed, or still unknown. */
const blipState = new Map<string, "ok" | "error">();

function useBlipFailed(url: string | null): boolean {
  const [, bump] = useState(0);
  const state = url ? blipState.get(url) : undefined;

  useEffect(() => {
    if (!url || blipState.has(url)) return;
    let alive = true;
    const probe = new Image();
    probe.onload = () => {
      blipState.set(url, "ok");
      if (alive) bump((n) => n + 1);
    };
    probe.onerror = () => {
      blipState.set(url, "error");
      if (alive) bump((n) => n + 1);
    };
    probe.src = url;
    return () => {
      alive = false;
    };
  }, [url]);

  return state === "error";
}

interface PlaceBadgeProps {
  icon?: string;
  category?: string;
  /** Blip colour; white-ish or missing uses the category colour. */
  color?: string;
  /** Diameter in u. */
  size: number;
  className?: string;
  style?: CSSProperties;
  title?: string;
}

/** Round place badge: the GTA blip sprite (tinted like the radar), an image, or the lucide glyph on the category colour. A sprite that fails to load falls back to the glyph. */
function PlaceBadge({
  icon,
  category,
  color,
  size,
  className,
  style,
  title,
}: PlaceBadgeProps) {
  const fill = placeFill(color, category);
  const ink = glyphOn(fill);
  const blip = blipImage(icon);
  const blipFailed = useBlipFailed(blip);
  const glyph = (
    <PlaceGlyph
      icon={icon}
      category={category}
      className="size-[55%]"
      color={ink}
      strokeWidth={2.2}
    />
  );
  const mask = blip ? `url("${blip}")` : "";

  const badge = (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        className,
      )}
      style={{
        width: `calc(var(--u) * ${size})`,
        height: `calc(var(--u) * ${size})`,
        background: fill,
        ...style,
      }}
    >
      {blip && !blipFailed ? (
        <span
          aria-hidden
          className="block size-[64%]"
          style={{
            background: ink,
            WebkitMaskImage: mask,
            maskImage: mask,
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
          }}
        />
      ) : isImageIcon(icon) ? (
        <RemoteImage
          src={icon}
          className="size-full object-cover"
          fallback={glyph}
        />
      ) : (
        glyph
      )}
    </span>
  );
  return title ? (
    <Tooltip label={title} asChild>
      {badge}
    </Tooltip>
  ) : (
    badge
  );
}

export default memo(PlaceBadge);
