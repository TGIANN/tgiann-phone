import type { RefObject } from "react";
import { motion, type TargetAndTransition } from "motion/react";
import { useAnim } from "@/lib/anim";
import type { HeroFrom } from "@/lib/anim/garage";
import VehicleImage from "@/components/apps/garage/tiles/VehicleImage";
import { stageGlow } from "@/components/apps/garage/vehicleText";
import type { OriginRect } from "@/components/apps/garage/garageStore";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle } from "@/components/apps/garage/garageTypes";

/** Resting box of the hero car inside the detail scroll content (u). */
const HERO = { x: 20, y: 112, w: 350, h: 158 };
export const HERO_STAGE_H = 300;

/** Model name set as large as fits the stage width. */
const watermarkSize = (text: string) => Math.max(34, Math.min(84, 540 / Math.max(1, text.length)));

/** Transform that places the hero box over the card image it came from. */
function heroFrom(origin: OriginRect | null): HeroFrom | null {
  if (!origin || origin.w <= 0) return null;
  return {
    x: origin.x + origin.w / 2 - (HERO.x + HERO.w / 2),
    y: origin.y + origin.h / 2 - (HERO.y + HERO.h / 2),
    scale: origin.w / HERO.w,
  };
}

interface HeroStageProps {
  v: PhoneVehicle;
  model: string;
  src: string;
  origin: OriginRect | null;
  /** Current scroll of the detail in u, read when the exit starts so the car lands back on the card. */
  scrollU: RefObject<number>;
  t: GarageTheme;
}

/** Car on a lit stage: a pool of light tinted by the paint, the model name set huge and faint behind it, and a floor shadow. */
export default function HeroStage({ v, model, src, origin, scrollU, t }: HeroStageProps) {
  const anim = useAnim();
  const from = heroFrom(origin);
  const hero = anim.garageHero(from);

  return (
    <div className="relative shrink-0 overflow-hidden" style={{ height: `calc(var(--u) * ${HERO_STAGE_H})` }}>
      <span
        aria-hidden
        className="absolute top-[calc(var(--u)*40)] left-[calc(var(--u)*-35)] h-[calc(var(--u)*300)] w-[calc(var(--u)*460)]"
        style={{ background: `radial-gradient(closest-side, ${stageGlow(v, t, 1)}, rgba(0,0,0,0))` }}
      />
      <p
        aria-hidden
        className="absolute inset-x-0 top-[calc(var(--u)*92)] overflow-hidden text-center leading-none font-black tracking-[-0.03em] whitespace-nowrap uppercase select-none"
        style={{ color: t.text, opacity: t.dark ? 0.06 : 0.05, fontSize: `calc(var(--u) * ${watermarkSize(model)})` }}
      >
        {model}
      </p>
      <span
        aria-hidden
        className="absolute h-[calc(var(--u)*26)]"
        style={{ left: `calc(var(--u) * ${HERO.x + 30})`, width: `calc(var(--u) * ${HERO.w - 60})`, top: `calc(var(--u) * ${HERO.y + HERO.h - 14})`, background: `radial-gradient(closest-side, ${t.floor}, rgba(0,0,0,0))` }}
      />
      <motion.div
        variants={{ initial: hero.initial as TargetAndTransition, animate: hero.animate as TargetAndTransition, exit: () => anim.garageHero(from, scrollU.current ?? 0).exit as TargetAndTransition }}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={hero.transition}
        className="absolute"
        style={{ left: `calc(var(--u) * ${HERO.x})`, top: `calc(var(--u) * ${HERO.y})`, width: `calc(var(--u) * ${HERO.w})`, height: `calc(var(--u) * ${HERO.h})` }}
      >
        <VehicleImage src={src} tone={t.faint} className="size-full" />
      </motion.div>
    </div>
  );
}
