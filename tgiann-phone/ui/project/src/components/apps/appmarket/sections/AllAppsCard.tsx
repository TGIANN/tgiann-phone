import { faChevronRight, faTrophy } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import AppIcon from "@/components/appIcons/AppIcon";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import type { PhoneAppEntry } from "@/types/apps";

const STACK = 5;

/** Entry to the full ranking: the leaders' icons fanned out, the app count and a trophy. */
export default function AllAppsCard({ apps, game, t }: { apps: PhoneAppEntry[]; game: boolean; t: StoreTheme }) {
  const lang = useLang();
  const shown = apps.slice(0, STACK);
  return (
    <button
      type="button"
      onClick={() => storeNav.push({ kind: "ranking", game })}
      className="relative flex w-full cursor-pointer items-center gap-[calc(var(--u)*14)] overflow-hidden rounded-[calc(var(--u)*20)] p-[calc(var(--u)*16)] text-left text-white transition duration-150 hover:brightness-110 active:scale-98"
      style={{ background: "linear-gradient(135deg, #2a67eb 0%, #6a3df0 55%, #b03dd8 100%)", boxShadow: t.dark ? "none" : "0 calc(var(--u) * 8) calc(var(--u) * 24) rgba(42,103,235,0.25)" }}
    >
      <span className="pointer-events-none absolute right-[calc(var(--u)*-10)] bottom-[calc(var(--u)*-14)]">
        <FaIcon icon={faTrophy} className="size-[calc(var(--u)*96)]" style={{ color: "rgba(255,255,255,0.15)" }} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*10)]">
        <span className="flex">
          {shown.map((app, i) => (
            <span
              key={app.id}
              className="relative rounded-[calc(var(--u)*11)] shadow-[0_0_0_calc(var(--u)*2)_rgba(255,255,255,0.9)]"
              style={{ marginLeft: i === 0 ? 0 : "calc(var(--u) * -10)", zIndex: STACK - i }}
            >
              <AppIcon appId={app.id} className="block size-[calc(var(--u)*42)] rounded-[calc(var(--u)*10)]" />
            </span>
          ))}
        </span>
        <span>
          <span className="block text-[calc(var(--u)*19)] leading-[calc(var(--u)*24)] font-bold">{lang(game ? "UI_APPMARKET_ALL_GAMES" : "UI_APPMARKET_ALL_APPS")}</span>
          <span className="block text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] text-white/75">{lang("UI_APPMARKET_ALL_SUB", apps.length)}</span>
        </span>
      </span>
      <span className="grid size-[calc(var(--u)*34)] shrink-0 place-items-center rounded-full bg-white/20">
        <FaIcon icon={faChevronRight} className="size-[calc(var(--u)*13)]" />
      </span>
    </button>
  );
}
