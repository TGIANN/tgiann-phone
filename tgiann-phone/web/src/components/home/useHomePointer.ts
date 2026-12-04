import { useEffect, useRef, type RefObject } from "react";
import type { ScreenRect } from "@/lib/homeIconRects";
import { DRAG_SLOP_PX, LONG_PRESS_MS, MENU_DRAG_SLOP, PULL_TRIGGER, SWIPE_SLOP_PX } from "@/components/home/homeTuning";
import { createGesture, toU, type Gesture, type Pager } from "@/components/home/pointerGesture";
import { hitRect, isTileHit, readHit, type HitWorld } from "@/components/home/homeHit";
import type { HomeHit, TileHit } from "@/components/home/dragTypes";

export interface HomePointerDeps {
  rootRef: RefObject<HTMLDivElement | null>;
  /** The visible 390x844 canvas: pointer positions are measured against it. */
  canvasRef: RefObject<HTMLDivElement | null>;
  world: HitWorld;
  editMode: boolean;
  menuOpen: boolean;
  dragging: () => boolean;
  homePager: Pager;
  folderPager: Pager | null;
  onTap: (hit: HomeHit, rect: ScreenRect | null) => void;
  onMenu: (hit: TileHit, rect: ScreenRect) => void;
  onMenuDrag: () => void;
  onWallHold: () => void;
  onPull: () => void;
  onSwipe: () => void;
  drag: {
    start: (hit: TileHit, rect: ScreenRect, p: { x: number; y: number }) => void;
    move: (p: { x: number; y: number }) => void;
    end: () => void;
    cancel: () => void;
  };
}

/** Home pointer recognizer: tap, long-press menu, wallpaper hold, page swipe, drag (also straight out of the menu). */
export function useHomePointer(deps: HomePointerDeps) {
  "use no memo";
  const d = useRef(deps);
  const g = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const lastPoint = useRef({ x: 0, y: 0 });

  useEffect(() => {
    d.current = deps;
  });

  const at = (e: PointerEvent, s: Gesture) => toU({ x: e.clientX, y: e.clientY }, s);

  const unpress = (s: Gesture) => s.el?.removeAttribute("data-pressed");

  const beginDrag = (s: Gesture, e: PointerEvent) => {
    if (!isTileHit(s.hit)) return;
    s.mode = "drag";
    suppressClick.current = true;
    d.current.drag.start(s.hit, hitRect(s.hit, d.current.world.dockApps.length), at(e, s));
    d.current.drag.move(at(e, s));
  };

  const longPress = () => {
    const s = g.current;
    if (!s || s.mode !== "pending") return;
    unpress(s);
    if (isTileHit(s.hit)) {
      s.mode = "menu";
      d.current.onMenu(s.hit, hitRect(s.hit, d.current.world.dockApps.length));
    } else if (s.hit.kind === "wall") {
      s.mode = "dead";
      d.current.onWallHold();
    }
  };

  const onMove = (e: PointerEvent) => {
    const s = g.current;
    if (!s || e.pointerId !== s.id) return;
    lastPoint.current = { x: e.clientX, y: e.clientY };
    const dx = e.clientX - s.x0;
    const dy = e.clientY - s.y0;
    const dist = Math.hypot(dx, dy);
    if (s.mode === "pending") {
      if (d.current.editMode && isTileHit(s.hit) && dist >= DRAG_SLOP_PX) return beginDrag(s, e);
      if (dist <= SWIPE_SLOP_PX) return;
      window.clearTimeout(s.timer);
      unpress(s);
      const horizontal = Math.abs(dx) > Math.abs(dy);
      const inFolder = s.hit.kind === "panel" || s.hit.kind === "folderApp";
      if (horizontal && inFolder && d.current.folderPager) {
        s.mode = "folderSwipe";
        d.current.folderPager.swipeStart();
      } else if (horizontal && (s.hit.kind === "wall" || s.hit.kind === "grid" || s.hit.kind === "dock")) {
        s.mode = "swipe";
        suppressClick.current = true;
        d.current.homePager.swipeStart();
        d.current.onSwipe();
      } else s.mode = "dead";
    }
    if (s.mode === "swipe") d.current.homePager.swipeMove(dx / s.scale);
    else if (s.mode === "folderSwipe") d.current.folderPager?.swipeMove(dx / s.scale);
    else if (s.mode === "drag") d.current.drag.move(at(e, s));
    else if (s.mode === "menu" && s.menuAt) {
      const p = at(e, s);
      if (Math.hypot(p.x - s.menuAt.x, p.y - s.menuAt.y) > MENU_DRAG_SLOP) {
        d.current.onMenuDrag();
        beginDrag(s, e);
      }
    }
  };

  const finish = (e: PointerEvent, cancelled: boolean) => {
    const s = g.current;
    if (!s || e.pointerId !== s.id) return;
    g.current = null;
    window.clearTimeout(s.timer);
    unpress(s);
    s.off();
    if (s.mode === "swipe") d.current.homePager.swipeEnd();
    else if (s.mode === "folderSwipe") d.current.folderPager?.swipeEnd();
    else if (s.mode === "drag") (cancelled ? d.current.drag.cancel : d.current.drag.end)();
    else if (s.mode === "pending" && !cancelled) d.current.onTap(s.hit, isTileHit(s.hit) ? hitRect(s.hit, d.current.world.dockApps.length) : null);
    else if (s.mode === "dead" && s.pull) {
      const dy = e.clientY - s.y0;
      if (dy > s.height * PULL_TRIGGER && dy > Math.abs(e.clientX - s.x0)) d.current.onPull();
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const root = d.current.rootRef.current;
    const target = e.target as Element;
    if (e.button !== 0 || !root || !root.contains(target) || target.closest("[data-home-ignore]")) return;
    if (g.current || d.current.menuOpen || d.current.dragging()) return;
    const box = (d.current.canvasRef.current ?? root).getBoundingClientRect();
    const { hit, el } = readHit(target, d.current.world);
    const s = createGesture(e, box, hit, el, d.current.editMode);
    if (!d.current.editMode) s.el?.setAttribute("data-pressed", "");
    if (!d.current.editMode && (isTileHit(hit) || hit.kind === "wall")) {
      s.timer = window.setTimeout(() => {
        s.menuAt = toU(lastPoint.current, s);
        longPress();
      }, LONG_PRESS_MS);
    }
    lastPoint.current = { x: e.clientX, y: e.clientY };
    g.current = s;
    const up = (ev: PointerEvent) => finish(ev, false);
    const cancel = (ev: PointerEvent) => finish(ev, true);
    s.off = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  };

  /** Capture phase: runs even when a badge or button stops the bubbling pointerdown. */
  const onPointerDownCapture = () => {
    suppressClick.current = false;
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const onContextMenu = (e: React.MouseEvent) => {
    const root = d.current.rootRef.current;
    const target = e.target as Element;
    if (!root || !root.contains(target) || target.closest("[data-home-ignore]")) return;
    e.preventDefault();
    if (g.current || d.current.menuOpen || d.current.dragging()) return;
    const { hit } = readHit(target, d.current.world);
    if (isTileHit(hit)) d.current.onMenu(hit, hitRect(hit, d.current.world.dockApps.length));
  };

  useEffect(() => {
    const gesture = g;
    return () => gesture.current?.off();
  }, []);

  return { onPointerDown, onPointerDownCapture, onClickCapture, onContextMenu };
}
