import { motion } from "motion/react";
import { Gamepad2, LayoutGrid, Search, UserRound, type LucideIcon } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import { storeNav, type StoreSection } from "@/components/apps/appmarket/appMarketNav";
import { STORE_BLUE, type StoreTheme } from "@/components/apps/appmarket/appMarketTheme";

const ITEMS: { id: StoreSection; icon: LucideIcon; key: string }[] = [
  { id: "games", icon: Gamepad2, key: "UI_APPMARKET_NAV_GAMES" },
  { id: "apps", icon: LayoutGrid, key: "UI_APPMARKET_NAV_APPS" },
  { id: "search", icon: Search, key: "UI_APPMARKET_NAV_SEARCH" },
  { id: "profile", icon: UserRound, key: "UI_APPMARKET_NAV_PROFILE" },
];

export const BOTTOM_NAV_H = 96;
const SLOT = 44;
const STEP = 72;

/** Round icon tabs on a solid bar; the active one sits on a soft blue disc (Figma 249:2269). */
export default function BottomNav({ section, t }: { section: StoreSection; t: StoreTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const index = Math.max(0, ITEMS.findIndex((item) => item.id === section));

  return (
    <nav className="absolute inset-x-0 bottom-0 z-20 flex justify-center pt-[calc(var(--u)*14)]" style={{ height: `calc(var(--u) * ${BOTTOM_NAV_H})`, background: t.nav, boxShadow: t.navShadow }}>
      <div className="relative flex h-[calc(var(--u)*44)] gap-[calc(var(--u)*28)]">
        <motion.span
          aria-hidden
          className="absolute top-0 left-0 size-[calc(var(--u)*44)] rounded-full"
          style={{ background: t.navActive }}
          initial={false}
          animate={{ x: `${(index * STEP * 100) / SLOT}%` }}
          transition={anim.socialThumb.transition}
        />
        {ITEMS.map(({ id, icon: Icon, key }) => {
          const active = id === section;
          return (
            <Tooltip key={id} label={lang(key)} className="inline-flex">
              <button
                type="button"
                aria-label={lang(key)}
                aria-current={active ? "page" : undefined}
                onClick={() => storeNav.section(id)}
                className="relative flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-75 active:scale-92"
                style={{ color: active ? STORE_BLUE : t.text }}
              >
                <Icon className="size-[calc(var(--u)*24)]" strokeWidth={active ? 2 : 1.6} fill={active && id === "apps" ? STORE_BLUE : "none"} />
              </button>
            </Tooltip>
          );
        })}
      </div>
    </nav>
  );
}
