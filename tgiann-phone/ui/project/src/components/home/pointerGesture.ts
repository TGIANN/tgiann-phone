import { SCREEN_W } from "@/lib/homeGeometry";
import { PULL_ZONE } from "@/components/home/homeTuning";
import type { HomeHit } from "@/components/home/dragTypes";

export interface Pager {
  swipeStart: () => void;
  swipeMove: (dx: number) => void;
  swipeEnd: () => void;
}

export type GestureMode = "pending" | "swipe" | "folderSwipe" | "menu" | "drag" | "dead";

/** One pointer from down to up; positions in client px, the canvas box cached at down. */
export interface Gesture {
  id: number;
  x0: number;
  y0: number;
  left: number;
  top: number;
  /** Client px per screen unit. */
  scale: number;
  height: number;
  hit: HomeHit;
  el: HTMLElement | null;
  mode: GestureMode;
  timer: number;
  menuAt: { x: number; y: number } | null;
  /** Started in the top band: a pull-down opens the app switcher. */
  pull: boolean;
  /** Removes this gesture's window listeners. */
  off: () => void;
}

export function createGesture(e: { pointerId: number; clientX: number; clientY: number }, box: DOMRect, hit: HomeHit, el: HTMLElement | null, editMode: boolean): Gesture {
  const inFolder = hit.kind === "backdrop" || hit.kind === "panel" || hit.kind === "folderApp";
  return {
    id: e.pointerId,
    x0: e.clientX,
    y0: e.clientY,
    left: box.left,
    top: box.top,
    scale: box.width / SCREEN_W,
    height: box.height,
    hit,
    el: el?.dataset.widget === undefined ? el : null,
    mode: "pending",
    timer: 0,
    menuAt: null,
    pull: !editMode && !inFolder && e.clientY - box.top < box.height * PULL_ZONE,
    off: () => {},
  };
}

/** Client point to screen units. */
export function toU(p: { x: number; y: number }, s: Gesture): { x: number; y: number } {
  return { x: (p.x - s.left) / s.scale, y: (p.y - s.top) / s.scale };
}
