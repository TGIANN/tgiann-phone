/** Home screen gesture feel. Distances in screen units unless noted. */

/** Press-and-hold time for the context menu (tile) or edit mode (wallpaper). */
export const LONG_PRESS_MS = 500;
/** Pointer travel in px that turns a press into a swipe (and cancels the long press). */
export const SWIPE_SLOP_PX = 10;
/** Pointer travel in px that starts dragging a tile in edit mode. */
export const DRAG_SLOP_PX = 6;
/** Travel after the long-press menu opened that turns the hold into a drag. */
export const MENU_DRAG_SLOP = 8;
/** Resistance past the first / last page. */
export const RUBBER_BAND = 0.35;
/** Momentum projection deceleration rate. */
export const PROJECT_DECEL = 0.998;
/** Quiet time that ends one mouse-wheel gesture (one page per gesture). */
export const WHEEL_GESTURE_MS = 350;
/** How long page dots stay in the search pill after paging settles. */
export const DOTS_HOLD_MS = 2000;
/** Hover on an occupied cell before its icons shift aside. */
export const REFLOW_DWELL_MS = 200;
/** Hover over an app before the folder plate appears. */
export const FOLDER_ARM_MS = 400;
/** Total hover over a folder before it springs open. */
export const FOLDER_OPEN_MS = 1000;
/** Screen edge band that flips pages while dragging. */
export const EDGE_ZONE = 22;
/** Hold time in the edge band per page flip. */
export const EDGE_FLIP_MS = 600;
/** Drag ghost scale while lifted, and the context-menu lift. */
export const GHOST_SCALE = 1.1;
export const MENU_LIFT_SCALE = 1.06;
/** Share of the screen height from the top where a pull-down opens the app switcher. */
export const PULL_ZONE = 0.2;
export const PULL_TRIGGER = 0.08;
