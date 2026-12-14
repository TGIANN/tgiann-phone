import AppTileVisual from "@/components/home/tiles/AppTileVisual";
import type { HomeSearchApp } from "@/components/home/homeSearch/useHomeSearchApps";
import { HOME_SEARCH_INK } from "@/components/home/homeSearch/homeSearchTheme";

interface HomeSearchSuggestionsProps {
  title: string;
  apps: HomeSearchApp[];
  onOpen: (appId: string) => void;
}

/** Recently used apps as home-size icons. */
export default function HomeSearchSuggestions({ title, apps, onOpen }: HomeSearchSuggestionsProps) {
  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)]">
      <p className="px-[calc(var(--u)*4)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" style={{ color: HOME_SEARCH_INK.text }}>
        {title}
      </p>
      <div className="grid grid-cols-4">
        {apps.map((app) => (
          <button
            key={app.id}
            type="button"
            onClick={() => onOpen(app.id)}
            className="group flex cursor-pointer flex-col items-center gap-[calc(var(--u)*5)] outline-none"
          >
            <AppTileVisual
              appId={app.id}
              className="size-[calc(var(--u)*60)] rounded-[calc(var(--u)*13.5)] transition-[transform,filter,translate,scale,rotate] duration-150 group-hover:brightness-110 group-active:scale-94"
            />
            <span className="w-[calc(var(--u)*84)] truncate text-center text-[calc(var(--u)*12)] leading-[calc(var(--u)*14)]" style={{ color: HOME_SEARCH_INK.text }}>
              {app.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
