import { memo } from "react";
import { cn } from "@/lib/utils";
import AppIcon from "@/components/appIcons/AppIcon";

const u = (n: number) => `calc(var(--u) * ${n})`;

/** Home screen corner ratio of an app icon. */
const RADIUS = 0.225;

interface NotifAppIconProps {
  appId: string;
  /** Edge in u. */
  size: number;
  className?: string;
  /** Rounder corner than the home screen icon, in u (clips the icon). */
  radius?: number;
}

/** A notification's app icon: the home screen icon in the phone's icon look, `size` u square. */
function NotifAppIcon({ appId, size, className, radius }: NotifAppIconProps) {
  return (
    <span
      className={cn("block shrink-0", radius !== undefined && "overflow-hidden", className)}
      style={{ width: u(size), height: u(size), borderRadius: radius !== undefined ? u(radius) : undefined }}
    >
      <AppIcon appId={appId} className="size-full" />
    </span>
  );
}

interface NotifAppBadgeProps extends NotifAppIconProps {
  /** Ring cut out around the badge, in u. */
  ring: number;
  /** Ring color: the surface the badge sits on. */
  ringColor: string;
}

/** Small app icon over a person picture, set off from it by a concentric ring. */
export const NotifAppBadge = memo(function NotifAppBadge({ appId, size, ring, ringColor, className }: NotifAppBadgeProps) {
  const outer = size + ring * 2;
  return (
    <span className={cn("block shrink-0", className)} style={{ width: u(outer), height: u(outer), padding: u(ring), borderRadius: u(size * RADIUS + ring), background: ringColor }}>
      <AppIcon appId={appId} className="size-full" />
    </span>
  );
});

export default memo(NotifAppIcon);
