import { PET_STRIP, PULSE_CENTER_Y, PULSE_HOLE, PULSE_HOLE_R } from "@/components/pulseGeometry";

/** Width of the status bar strip the pet walks on. */
export const PET_STRIP_W = PET_STRIP.right - PET_STRIP.left;

/** The camera hole across the strip, in strip units. */
const PET_HOLE = {
  left: PULSE_HOLE.cx - PULSE_HOLE_R - PET_STRIP.left,
  right: PULSE_HOLE.cx + PULSE_HOLE_R - PET_STRIP.left,
};

/** Clear of the hole on both sides: where a pet `width` wide may stop. */
export const petAvoid = (width: number) => ({ min: PET_HOLE.left - width - 3, max: PET_HOLE.right + 3 });

/** Jump height over the hole, kept under the screen's top edge. */
export const petHopHeight = (height: number) => Math.min(18, petFeet(height) - height - 1);

/** Feet line of a pet `height` tall: centred on the status row's line (clock, camera hole, icons). */
export const petFeet = (height: number) => PULSE_CENTER_Y + height / 2;
