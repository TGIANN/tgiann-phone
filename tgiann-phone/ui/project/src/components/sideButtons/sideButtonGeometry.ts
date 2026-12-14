import actionImg from "@/assets/side/action.webp";
import volumeUpImg from "@/assets/side/volume-up.webp";
import volumeDownImg from "@/assets/side/volume-down.webp";
import powerImg from "@/assets/side/power.webp";

/* Side buttons outside the frame image's body (1530x3036, screen at x 120-1410 / y 120-2916, body x 92-1438).
   Positions are shares of the screen box so they follow the frame at any phone size. Each sprite is 8 frame px wide
   (left x 84-92, the right side button x 1438-1446). */

const FRAME_PX_PER_U = 1290 / 390;
const FRAME_SCREEN_H = 2796;
const LEFT_X = 84;
const RIGHT_X = 1438;
const SPRITE_W = 8;
/** How far the buttons stick out of the body, in u. */
const BUTTON_W = 5;

export type SideButtonId = "action" | "volumeUp" | "volumeDown" | "power";

export interface SideButtonSpot {
  id: SideButtonId;
  src: string;
  left: string;
  top: string;
  width: string;
  height: string;
  /** On the right edge: it sinks to the left and its hit area reaches out to the right. */
  right: boolean;
}

const spot = (id: SideButtonId, src: string, y0: number, y1: number, x = LEFT_X): SideButtonSpot => ({
  id,
  src,
  right: x !== LEFT_X,
  left:
    x === LEFT_X
      ? `calc(var(--u) * ${(x + SPRITE_W - 120) / FRAME_PX_PER_U - BUTTON_W})`
      : `calc(var(--screen-w, var(--u) * 390) + var(--u) * ${(x - 1410) / FRAME_PX_PER_U})`,
  top: `${((y0 - 120) / FRAME_SCREEN_H) * 100}%`,
  width: `calc(var(--u) * ${BUTTON_W})`,
  height: `${((y1 - y0) / FRAME_SCREEN_H) * 100}%`,
});

export const SIDE_BUTTONS: SideButtonSpot[] = [
  spot("action", actionImg, 589, 700),
  spot("volumeUp", volumeUpImg, 788, 992),
  spot("volumeDown", volumeDownImg, 1045, 1249),
  spot("power", powerImg, 927, 1249, RIGHT_X),
];

/** TGI Key span, as shares of the screen height. */
export const ACTION_SPAN = { top: (589 - 120) / FRAME_SCREEN_H, bottom: (700 - 120) / FRAME_SCREEN_H };

/** Volume slider span (top of volume up to bottom of volume down), as shares of the screen height. */
export const VOLUME_SPAN = { top: (788 - 120) / FRAME_SCREEN_H, bottom: (1249 - 120) / FRAME_SCREEN_H };

/** How far a pressed button sinks into the frame. */
export const PRESS_DEPTH = "calc(var(--u) * 2)";
