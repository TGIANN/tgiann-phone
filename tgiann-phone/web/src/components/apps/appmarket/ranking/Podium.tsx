import { faCrown } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import AppIcon from "@/components/appIcons/AppIcon";
import { useAppStats } from "@/components/apps/appmarket/appMarketData";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import { RatingBadge } from "@/components/apps/appmarket/tiles/Stars";
import InstallButton from "@/components/apps/appmarket/tiles/InstallButton";
import { formatCount } from "@/lib/format";
import type { PhoneAppEntry } from "@/types/apps";

/** Medal colors of the 1st, 2nd and 3rd steps. */
const MEDALS = [
  { top: "#ffd76a", bottom: "#e0a100", ink: "#5a3d00" },
  { top: "#e9edf2", bottom: "#a9b3bf", ink: "#3b434d" },
  { top: "#f2b98a", bottom: "#b8682f", ink: "#4a2508" },
];
/** Step heights and icon sizes in u, by place. */
const STEP_H = [118, 88, 68];
const ICON = [76, 62, 62];

function Step({ app, place, t }: { app: PhoneAppEntry; place: number; t: StoreTheme }) {
  const stats = useAppStats(app.id);
  const medal = MEDALS[place];
  const icon = `calc(var(--u) * ${ICON[place]})`;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => storeNav.openApp(app.id)}
      onKeyDown={(e) => e.key === "Enter" && storeNav.openApp(app.id)}
      className="flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-end outline-none transition duration-150 hover:brightness-105 active:scale-97"
    >
      {place === 0 && <FaIcon icon={faCrown} className="mb-[calc(var(--u)*4)] size-[calc(var(--u)*22)]" style={{ color: medal.bottom }} />}
      <span className="shrink-0 overflow-hidden rounded-[calc(var(--u)*16)] shadow-[0_calc(var(--u)*6)_calc(var(--u)*16)_rgba(0,0,0,0.2)]" style={{ width: icon, height: icon }}>
        <AppIcon appId={app.id} className="block size-full" />
      </span>
      <span className="mt-[calc(var(--u)*8)] w-full truncate px-[calc(var(--u)*4)] text-center text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)] font-semibold" style={{ color: t.text }}>
        {app.label}
      </span>
      <span className="mt-[calc(var(--u)*4)] flex items-center gap-[calc(var(--u)*4)]">
        <RatingBadge rating={stats.rating} text={t.text} muted={t.muted} chip={t.card} />
        <span className="text-[calc(var(--u)*12)] tabular-nums" style={{ color: t.muted }}>
          {formatCount(stats.downloads)}
        </span>
      </span>
      <InstallButton app={app} className="mt-[calc(var(--u)*8)] mb-[calc(var(--u)*10)]" />
      <span
        className="flex w-full items-start justify-center rounded-t-[calc(var(--u)*14)] pt-[calc(var(--u)*8)] text-[calc(var(--u)*30)] leading-none font-black"
        style={{ height: `calc(var(--u) * ${STEP_H[place]})`, background: `linear-gradient(180deg, ${medal.top}, ${medal.bottom})`, color: medal.ink }}
      >
        {place + 1}
      </span>
    </div>
  );
}

/** Top three on a podium: 2nd left, 1st in the middle (tallest, crown), 3rd right. */
export default function Podium({ apps, t }: { apps: PhoneAppEntry[]; t: StoreTheme }) {
  const order = [1, 0, 2].filter((place) => apps[place]);
  return (
    <div className="flex items-end gap-[calc(var(--u)*8)] px-[calc(var(--u)*4)] pt-[calc(var(--u)*8)]">
      {order.map((place) => (
        <Step key={apps[place].id} app={apps[place]} place={place} t={t} />
      ))}
    </div>
  );
}
