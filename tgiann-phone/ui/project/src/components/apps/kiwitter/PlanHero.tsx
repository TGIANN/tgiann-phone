import { motion } from "motion/react";
import { BadgeCheck, Crown } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import type { SocialPlan, SocialPlanInfo } from "@/types/social";
import {
  planPrefix,
  planPriceLabel,
} from "@/components/apps/kiwitter/planText";

const HERO_BG =
  "radial-gradient(circle at 88% 0%, rgba(255,255,255,0.3), rgba(255,255,255,0) 55%), linear-gradient(150deg, #1d9bf0 0%, #1a7fd0 48%, #0e4f8f 100%)";

/** Accent card on top of a plan screen: plan icon, name, tagline and the price. */
export default function PlanHero({
  plan,
  info,
}: {
  plan: SocialPlan;
  info: SocialPlanInfo | null;
}) {
  const anim = useAnim();
  const lang = useLang();
  const Icon = plan === "premium" ? Crown : BadgeCheck;
  const prefix = planPrefix(plan);
  return (
    <div
      className="relative overflow-hidden rounded-[calc(var(--u)*24)] px-[calc(var(--u)*20)] pt-[calc(var(--u)*22)] pb-[calc(var(--u)*20)] shadow-[0_calc(var(--u)*10)_calc(var(--u)*28)_rgba(14,79,143,0.35)]"
      style={{ background: HERO_BG }}
    >
      <Icon
        aria-hidden
        className="pointer-events-none absolute -right-[calc(var(--u)*26)] -bottom-[calc(var(--u)*30)] size-[calc(var(--u)*150)] text-white"
        strokeWidth={1.4}
        style={{ opacity: 0.12, transform: "rotate(-14deg)" }}
      />
      <motion.div
        {...anim.popIn}
        className="flex size-[calc(var(--u)*52)] items-center justify-center rounded-[calc(var(--u)*16)]"
        style={{ background: "rgba(255,255,255,0.2)" }}
      >
        <Icon
          className="size-[calc(var(--u)*28)] text-white"
          strokeWidth={2}
          fill="rgba(255,255,255,0.35)"
        />
      </motion.div>
      <h2 className="mt-[calc(var(--u)*16)] text-[calc(var(--u)*26)] leading-[calc(var(--u)*30)] font-bold tracking-[-0.01em] text-white">
        {lang(prefix)}
      </h2>
      <p
        className="mt-[calc(var(--u)*6)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)]"
        style={{ color: "rgba(255,255,255,0.82)" }}
      >
        {lang(`${prefix}_TAGLINE`)}
      </p>
      <div
        className="mt-[calc(var(--u)*18)] flex h-[calc(var(--u)*34)] w-fit items-center rounded-full bg-white px-[calc(var(--u)*16)] text-[calc(var(--u)*15)] font-bold tabular-nums"
        style={{
          color: "#0e4f8f",
          visibility: info === null ? "hidden" : "visible",
        }}
      >
        {info ? planPriceLabel(lang, info) : ""}
      </div>
    </div>
  );
}
