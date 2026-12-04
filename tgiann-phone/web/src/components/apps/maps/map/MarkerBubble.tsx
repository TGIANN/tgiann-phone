import { memo } from "react";
import { MapPin, Smartphone } from "lucide-react";
import type { MapMarker } from "@/types/maps";
import Avatar from "@/components/Avatar";
import PlaceBadge from "@/components/apps/maps/map/PlaceBadge";
import { MAPS_ACCENT } from "@/components/apps/maps/mapsTheme";
import Tooltip from "@/components/Tooltip";
import { savedIcon } from "@/components/apps/maps/saved/placeIcons";

const RING =
  "0 0 0 calc(var(--u) * 2) #ffffff, 0 calc(var(--u) * 3) calc(var(--u) * 10) rgba(0,0,0,0.35)";
const BUBBLE =
  "absolute top-0 left-0 flex cursor-pointer items-center justify-center rounded-full transition-transform duration-150 hover:-translate-x-1/2 hover:-translate-y-1/2 hover:scale-112 -translate-x-1/2 -translate-y-1/2";

interface GlyphBubbleProps {
  icon?: string;
  category?: string;
  color?: string;
  size: number;
  title?: string;
}

/** Round place bubble on the map: blip sprite, image or glyph on the place colour, in a white ring. */
export const GlyphBubble = memo(function GlyphBubble({
  icon,
  category,
  color,
  size,
  title,
}: GlyphBubbleProps) {
  return (
    <PlaceBadge
      icon={icon}
      category={category}
      color={color}
      size={size}
      title={title}
      className={BUBBLE}
      style={{ boxShadow: RING }}
    />
  );
});

/** Body of a layer marker (saved place, person, device, pin). */
export const LayerBubble = memo(function LayerBubble({
  marker,
}: {
  marker: MapMarker;
}) {
  if (marker.kind === "person") {
    return (
      <Tooltip label={marker.label ?? ""} asChild>
        <div
          className={BUBBLE}
          style={{
            width: "calc(var(--u) * 38)",
            height: "calc(var(--u) * 38)",
            boxShadow: `${RING}, 0 0 0 calc(var(--u) * 4) ${marker.color ?? MAPS_ACCENT}`,
          }}
        >
          <Avatar
            src={marker.avatarUrl}
            name={marker.label}
            initialSize={16}
            className="size-full"
          />
        </div>
      </Tooltip>
    );
  }
  if (marker.kind === "place")
    return (
      <GlyphBubble
        icon={marker.icon}
        color={marker.color}
        size={28}
        title={marker.label}
      />
    );
  // A saved place wears the icon and colour picked in its save form
  const saved = marker.kind === "saved" ? savedIcon(marker.icon) : null;
  const Glyph = saved ? saved.icon : marker.kind === "device" ? Smartphone : MapPin;
  const fill = marker.color ?? (saved ? saved.color : marker.kind === "device" ? "#34c759" : MAPS_ACCENT);
  return (
    <Tooltip label={marker.label ?? ""} asChild>
      <div
        className={BUBBLE}
        style={{
          width: "calc(var(--u) * 30)",
          height: "calc(var(--u) * 30)",
          background: fill,
          boxShadow: RING,
        }}
      >
        <Glyph className="size-[55%]" color="#ffffff" strokeWidth={2.2} />
      </div>
    </Tooltip>
  );
});
