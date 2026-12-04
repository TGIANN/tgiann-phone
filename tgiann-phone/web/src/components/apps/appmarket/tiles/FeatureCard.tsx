import AppIcon from "@/components/appIcons/AppIcon";
import RemoteImage from "@/components/RemoteImage";
import { APP_ICON_COLORS } from "@/lib/appIconColors";
import { getAppMeta } from "@/lib/apps";
import { cn } from "@/lib/utils";
import type { PhoneAppEntry } from "@/types/apps";

const SHADE = "linear-gradient(180deg, rgba(0,0,0,0.04) 0%, rgba(0,0,0,0.22) 100%)";
const FALLBACK = "linear-gradient(180deg, #2089FF 0%, #3253E6 100%)";

/** Card background of an app without screenshots: its icon colors, shaded. */
function appCardBackground(app: PhoneAppEntry): string {
  const colors = APP_ICON_COLORS[app.id];
  const base = colors?.bg ?? (app.source === "builtin" ? getAppMeta(app.id).gradient : FALLBACK);
  return `${SHADE}, ${base}`;
}

interface FeatureCardProps {
  app: PhoneAppEntry;
  /** Screenshot url; omitted = icon + name on the app's colors (Figma detail card). */
  image?: string;
  className?: string;
}

/** Wide rounded card: an app screenshot, or the icon and name on its colors. */
export default function FeatureCard({ app, image, className }: FeatureCardProps) {
  if (image) {
    return (
      <RemoteImage
        src={image}
        alt={app.label}
        className={cn("shrink-0 rounded-[calc(var(--u)*12)] object-cover", className)}
        fallback={<IconCard app={app} className={className} />}
      />
    );
  }
  return <IconCard app={app} className={className} />;
}

function IconCard({ app, className }: { app: PhoneAppEntry; className?: string }) {
  return (
    <span className={cn("flex shrink-0 items-center justify-center gap-[calc(var(--u)*12)] overflow-hidden rounded-[calc(var(--u)*12)] px-[calc(var(--u)*20)]", className)} style={{ background: appCardBackground(app) }}>
      <AppIcon appId={app.id} className="size-[calc(var(--u)*66)] shrink-0 rounded-[calc(var(--u)*10)] shadow-[0_calc(var(--u)*6)_calc(var(--u)*16)_rgba(0,0,0,0.18)]" />
      <span className="min-w-0 truncate text-[calc(var(--u)*22)] leading-[calc(var(--u)*28)] font-medium text-white">{app.label}</span>
    </span>
  );
}
