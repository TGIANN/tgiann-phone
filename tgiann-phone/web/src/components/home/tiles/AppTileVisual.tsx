import AppIcon from "@/components/appIcons/AppIcon";

interface AppTileVisualProps {
  appId: string;
  className?: string;
  /** Icon resting on the bare wallpaper (home grid): its background-position into the wallpaper box. */
  glassPos?: string;
}

/** An app's icon in the current icon appearance, any size via className; corner radius scales with the size. Calendar draws today's date. */
export default function AppTileVisual({ appId, className, glassPos }: AppTileVisualProps) {
  return <AppIcon appId={appId} className={className} glassPos={glassPos} />;
}
