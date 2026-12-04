import { useAppSelector } from "@/app/hooks";
import type { MotionLevel } from "@/store/settingsSlice";
import { createAnimTools } from "@/lib/anim/factory";
import { phonePresets } from "@/lib/anim/phone";
import { lockPresets } from "@/lib/anim/lock";
import { homePresets } from "@/lib/anim/home";
import { setupPresets } from "@/lib/anim/setup";
import { notificationPresets } from "@/lib/anim/notification";
import { mediaPresets } from "@/lib/anim/media";
import { callsPresets } from "@/lib/anim/calls";
import { commonPresets } from "@/lib/anim/common";
import { systemPresets } from "@/lib/anim/system";
import { shopPresets } from "@/lib/anim/shop";
import { bankPresets } from "@/lib/anim/bank";
import { socialPresets } from "@/lib/anim/social";
import { homeScreenPresets } from "@/lib/anim/homeScreen";
import { launchPresets } from "@/lib/anim/launch";
import { pulsePresets } from "@/lib/anim/pulse";
import { calendarPresets } from "@/lib/anim/calendar";
import { mailPresets } from "@/lib/anim/mail";
import { mapsPresets } from "@/lib/anim/maps";
import { otpPresets } from "@/lib/anim/otp";
import { garagePresets } from "@/lib/anim/garage";
import { clockPresets } from "@/lib/anim/clock";

/**
 * Central animation library. Every animated element in the phone takes its
 * preset from here — never hand-roll initial/animate/exit/transition in
 * components. Presets live in category files (phone/lock/home/setup/...);
 * new apps add their own file and spread it below.
 * `settings.motionLevel` scales everything from one place:
 * "full" = designed motion, "reduced" = halved durations & no springs,
 * "off" = instant.
 */
function makePresets(level: MotionLevel) {
  const tools = createAnimTools(level);
  return {
    ...phonePresets(tools),
    ...lockPresets(tools),
    ...homePresets(tools),
    ...setupPresets(tools),
    ...notificationPresets(tools),
    ...mediaPresets(tools),
    ...callsPresets(tools),
    ...commonPresets(tools),
    ...systemPresets(tools),
    ...shopPresets(tools),
    ...bankPresets(tools),
    ...socialPresets(tools),
    ...homeScreenPresets(tools),
    ...launchPresets(tools),
    ...pulsePresets(tools),
    ...calendarPresets(tools),
    ...mailPresets(tools),
    ...mapsPresets(tools),
    ...otpPresets(tools),
    ...garagePresets(tools),
    ...clockPresets(tools),
    /** Level-scaled seconds for CSS transitions that cannot take a preset. */
    dur: tools.dur,
  };
}

export type AnimPresets = ReturnType<typeof makePresets>;
export type { AnimPreset, AnimTools } from "@/lib/anim/factory";

const presetCache = new Map<MotionLevel, AnimPresets>();

function presetsFor(level: MotionLevel): AnimPresets {
  let presets = presetCache.get(level);
  if (!presets) {
    presets = makePresets(level);
    presetCache.set(level, presets);
  }
  return presets;
}

/** Presets for the current motion level, built once per level and shared. Spread onto motion elements: `<motion.div {...anim.fade} />` */
export function useAnim(): AnimPresets {
  return presetsFor(useAppSelector((s) => s.settings.motionLevel));
}
