import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useSlidingThumb } from "@/hooks/useSlidingThumb";
import { storeNav, type StoreTab } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";

const TABS: { id: StoreTab; key: string }[] = [
  { id: "forYou", key: "UI_APPMARKET_TAB_FOR_YOU" },
  { id: "top", key: "UI_APPMARKET_TAB_TOP" },
  { id: "new", key: "UI_APPMARKET_TAB_NEW" },
  { id: "categories", key: "UI_APPMARKET_TAB_CATEGORIES" },
];

/** Text tabs over a hairline with a sliding underline (Figma 249:2080). */
export default function StoreTabs({ section, value, t }: { section: "games" | "apps"; value: StoreTab; t: StoreTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const labels = TABS.map((tab) => lang(tab.key));
  const { register, rect } = useSlidingThumb<StoreTab>(value, `appmarket-tabs:${labels.join("|")}`);

  return (
    <div role="tablist" className="relative flex h-[calc(var(--u)*32)] items-start gap-[calc(var(--u)*23)] px-[calc(var(--u)*16.5)]" style={{ borderBottom: `1px solid ${t.divider}` }}>
      {rect && (
        <motion.span
          aria-hidden
          className="absolute bottom-[-1px] left-0 h-[calc(var(--u)*1.5)] rounded-full"
          style={{ background: t.text }}
          initial={false}
          animate={{ x: rect.x, width: rect.width }}
          transition={anim.socialThumb.transition}
        />
      )}
      {TABS.map((tab, i) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            ref={register(tab.id)}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => storeNav.tab(section, tab.id)}
            className="relative h-full cursor-pointer px-[calc(var(--u)*7.5)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] whitespace-nowrap transition-colors duration-150 hover:text-[var(--tab-hover)]"
            style={{ color: active ? t.text : t.muted, ["--tab-hover" as string]: t.text }}
          >
            {labels[i]}
          </button>
        );
      })}
    </div>
  );
}
