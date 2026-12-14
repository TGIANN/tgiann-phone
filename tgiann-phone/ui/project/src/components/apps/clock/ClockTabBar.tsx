import { AlarmClock, Globe, Hourglass, Timer, type LucideIcon } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import { setClockTab, useClockStore } from "@/components/apps/clock/clockStore";
import { CLOCK_BAR_H } from "@/components/apps/clock/common/ClockControls";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";
import type { ClockTab } from "@/components/apps/clock/clockTypes";

const TABS: { id: ClockTab; icon: LucideIcon; label: string }[] = [
  { id: "alarm", icon: AlarmClock, label: "UI_CLOCK_TAB_ALARM" },
  { id: "world", icon: Globe, label: "UI_CLOCK_TAB_WORLD" },
  { id: "stopwatch", icon: Timer, label: "UI_CLOCK_TAB_STOPWATCH" },
  { id: "timer", icon: Hourglass, label: "UI_CLOCK_TAB_TIMER" },
];

/** Icon tab bar: the active tab sits in a soft accent capsule and draws a heavier glyph. */
export default function ClockTabBar({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const tab = useClockStore((s) => s.tab);

  return (
    <nav
      className="absolute inset-x-0 bottom-0 z-20 flex justify-center gap-[calc(var(--u)*16)] pt-[calc(var(--u)*12)]"
      style={{ height: `calc(var(--u) * ${CLOCK_BAR_H})`, background: t.bar, boxShadow: t.barShadow }}
    >
      {TABS.map(({ id, icon: Icon, label }) => {
        const active = tab === id;
        return (
          <Tooltip key={id} label={lang(label)} side="top" className="inline-flex h-fit">
            <button
              type="button"
              aria-label={lang(label)}
              aria-current={active ? "page" : undefined}
              onClick={() => setClockTab(id)}
              className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-80 active:scale-92"
              style={{ background: active ? t.accentSoft : "transparent", color: active ? t.accent : t.text }}
            >
              <Icon className="size-[calc(var(--u)*24)]" strokeWidth={active ? 2.3 : 1.6} />
            </button>
          </Tooltip>
        );
      })}
    </nav>
  );
}
