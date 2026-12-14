import { faHeartPulse, faMedal, faRankingStar } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useBlurFx } from "@/hooks/useBlurFx";
import { FaIcon } from "@/components/ui/FaIcon";
import Tooltip from "@/components/Tooltip";
import { TgiGlass } from "@/components/glass/TgiGlass";
import { setHealthTab, useHealthNav, type HealthTab } from "@/components/apps/health/healthNav";
import { HEART_TINT } from "@/components/apps/health/healthMetrics";

const TABS: { id: HealthTab; icon: typeof faMedal; label: string }[] = [
  { id: "summary", icon: faHeartPulse, label: "UI_HEALTH_SUMMARY" },
  { id: "awards", icon: faMedal, label: "UI_HEALTH_AWARDS" },
  { id: "board", icon: faRankingStar, label: "UI_HEALTH_BOARD" },
];

/** Bar height in u; the active pill sits PAD inside it, its radius = bar radius - PAD (concentric). */
const BAR_H = 56;
const PAD = 5;
const PILL_W = 68;

/** Floating glass tab bar, icons only with hover labels. */
export default function HealthTabBar() {
  const lang = useLang();
  const blurFx = useBlurFx();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const tab = useHealthNav((s) => s.tab);
  const u = (n: number) => `calc(var(--u) * ${n})`;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--u)*30)] z-20 flex justify-center">
      <TgiGlass
        blur={14}
        rim
        className="pointer-events-auto flex rounded-full shadow-[0_calc(var(--u)*8)_calc(var(--u)*24)_rgba(0,0,0,0.25)]"
        style={{ height: u(BAR_H), padding: u(PAD), gap: u(2), background: dark ? `rgba(44,46,52,${blurFx ? 0.7 : 0.96})` : `rgba(255,255,255,${blurFx ? 0.72 : 0.97})`, ["--bb-r" as string]: "9999px" }}
      >
        {TABS.map(({ id, icon, label }) => {
          const active = tab === id;
          return (
            <Tooltip key={id} label={lang(label)} side="top" className="inline-flex">
              <button
                type="button"
                aria-label={lang(label)}
                aria-current={active ? "page" : undefined}
                onClick={() => setHealthTab(id)}
                className="flex h-full cursor-pointer items-center justify-center rounded-full transition duration-150 active:scale-94"
                style={{ width: u(PILL_W), background: active ? (dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.07)") : "transparent", color: active ? HEART_TINT : dark ? "#ffffff" : "#1a1a1a" }}
              >
                <FaIcon icon={icon} className="size-[calc(var(--u)*20)]" />
              </button>
            </Tooltip>
          );
        })}
      </TgiGlass>
    </div>
  );
}
