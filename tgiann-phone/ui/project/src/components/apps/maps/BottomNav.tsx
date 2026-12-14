import { motion } from "motion/react";
import { CarFront, Flag, Radar, type LucideIcon } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setMapsTab, setSelected } from "@/store/mapsSlice";
import type { MapsTab } from "@/types/maps";
import Tooltip from "@/components/Tooltip";
import { MAPS_ACCENT, type MapsTheme } from "@/components/apps/maps/mapsTheme";

const ITEMS: { id: MapsTab; icon: LucideIcon; key: string }[] = [
  { id: "explore", icon: CarFront, key: "UI_MAPS_TAB_EXPLORE" },
  { id: "saved", icon: Flag, key: "UI_MAPS_TAB_SAVED" },
  { id: "find", icon: Radar, key: "UI_MAPS_TAB_FIND" },
];

/** Icons centre in the upper 72u; the bottom 24u belongs to the home indicator. */
export const MAPS_NAV_H = 96;
const SLOT = 44;
const STEP = 60;

/** Three round icon tabs on a solid bar; the active one sits on a soft blue disc (Figma 36:2119). */
export default function BottomNav({ t }: { t: MapsTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const tab = useAppSelector((s) => s.maps.tab);
  const index = Math.max(0, ITEMS.findIndex((item) => item.id === tab));

  const pick = (id: MapsTab) => {
    if (id === tab) return;
    dispatch(setSelected(null));
    dispatch(setMapsTab(id));
  };

  return (
    <nav className="absolute inset-x-0 bottom-0 z-20 flex justify-center pt-[calc(var(--u)*14)]" style={{ height: `calc(var(--u) * ${MAPS_NAV_H})`, background: t.navBg, boxShadow: t.navShadow }}>
      <div className="relative flex h-[calc(var(--u)*44)] gap-[calc(var(--u)*16)]">
        <motion.span
          aria-hidden
          className="absolute top-0 left-0 size-[calc(var(--u)*44)] rounded-full"
          style={{ background: t.navActive, boxShadow: t.dark ? t.sheen : undefined }}
          initial={false}
          animate={{ x: `${(index * STEP * 100) / SLOT}%` }}
          transition={anim.socialThumb.transition}
        />
        {ITEMS.map(({ id, icon: Icon, key }) => {
          const active = id === tab;
          return (
            <Tooltip key={id} label={lang(key)} className="inline-flex">
              <button
                type="button"
                aria-label={lang(key)}
                aria-current={active ? "page" : undefined}
                onClick={() => pick(id)}
                className="relative flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-75 active:scale-92"
                style={{ color: active ? MAPS_ACCENT : t.text }}
              >
                <Icon className="size-[calc(var(--u)*24)]" strokeWidth={active ? 2 : 1.6} />
              </button>
            </Tooltip>
          );
        })}
      </div>
    </nav>
  );
}
