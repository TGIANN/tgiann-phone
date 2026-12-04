import type { LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Tooltip from "@/components/Tooltip";
import { useAnim } from "@/lib/anim";
import { useSocialTheme } from "@/components/social/socialTheme";

/** Bar height in u, home indicator clearance included. */
export const SOCIAL_TABBAR_H = 82;

export interface SocialTabItem<T extends string> {
  id: T;
  icon: LucideIcon;
  label: string;
  badge?: number;
}

interface SocialTabBarProps<T extends string> {
  items: SocialTabItem<T>[];
  active: T;
  onChange: (id: T) => void;
}

/** Icon tab bar with a sliding accent bar over the selected tab, placed by index (tabs share the width equally). */
export default function SocialTabBar<T extends string>({ items, active, onChange }: SocialTabBarProps<T>) {
  const t = useSocialTheme();
  const anim = useAnim();
  const index = items.findIndex((item) => item.id === active);

  return (
    <nav className="absolute inset-x-0 bottom-0 z-10 flex items-start px-[calc(var(--u)*8)] pb-[calc(var(--u)*28)]" style={{ height: `calc(var(--u) * ${SOCIAL_TABBAR_H})`, background: t.bg, borderTop: `1px solid ${t.divider}` }}>
      {index >= 0 && (
        <motion.span
          aria-hidden
          className="absolute top-[-1px] left-[calc(var(--u)*8)] flex h-[calc(var(--u)*3)] justify-center"
          style={{ width: `calc((100% - var(--u) * 16) / ${items.length})` }}
          initial={false}
          animate={{ x: `${index * 100}%` }}
          transition={anim.socialThumb.transition}
        >
          <span className="h-full w-[40%] rounded-full" style={{ background: t.accent }} />
        </motion.span>
      )}
      {items.map(({ id, icon: Icon, label, badge }) => {
        const on = id === active;
        return (
          <Tooltip key={id} label={label} side="top" className="flex h-[calc(var(--u)*54)] flex-1">
            <button
              type="button"
              aria-label={label}
              aria-current={on ? "page" : undefined}
              onClick={() => onChange(id)}
              className="relative flex size-full cursor-pointer items-center justify-center transition duration-150 hover:opacity-80 active:scale-90"
              style={{ color: on ? t.text : t.muted }}
            >
              <span className="relative flex">
                <Icon className="size-[calc(var(--u)*25)]" strokeWidth={on ? 2.4 : 1.9} />
                {badge !== undefined && badge > 0 && (
                  <span className="absolute -top-[calc(var(--u)*6)] -right-[calc(var(--u)*9)] flex h-[calc(var(--u)*17)] min-w-[calc(var(--u)*17)] items-center justify-center rounded-full px-[calc(var(--u)*4)] text-[calc(var(--u)*11)] leading-none font-bold text-white" style={{ background: t.accent, boxShadow: `0 0 0 calc(var(--u) * 2) ${t.bg}` }}>
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </span>
            </button>
          </Tooltip>
        );
      })}
    </nav>
  );
}
