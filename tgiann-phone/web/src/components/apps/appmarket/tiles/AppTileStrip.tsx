import AppIcon from "@/components/appIcons/AppIcon";
import { useDragScroll } from "@/hooks/useDragScroll";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import type { PhoneAppEntry } from "@/types/apps";

/** Horizontal strip of icon + name tiles (Figma "Recommended for you"). Mouse drag pans it. */
export default function AppTileStrip({ apps, t }: { apps: PhoneAppEntry[]; t: StoreTheme }) {
  const { ref, handlers } = useDragScroll<HTMLDivElement>();
  return (
    <div ref={ref} {...handlers} className="-mx-[calc(var(--u)*16)] flex gap-[calc(var(--u)*30.67)] overflow-x-auto px-[calc(var(--u)*16)] [&::-webkit-scrollbar]:hidden">
      {apps.map((app) => (
        <button
          key={app.id}
          type="button"
          onClick={() => storeNav.openApp(app.id)}
          className="flex w-[calc(var(--u)*66)] shrink-0 cursor-pointer flex-col items-center gap-[calc(var(--u)*4)] transition duration-150 hover:opacity-85 active:scale-95"
        >
          <AppIcon appId={app.id} className="size-[calc(var(--u)*64)] rounded-[calc(var(--u)*10)]" />
          <span className="w-full truncate text-center text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.text }}>
            {app.label}
          </span>
        </button>
      ))}
    </div>
  );
}
