import { useEffect, useRef, useState, type RefObject } from "react";
import { useAppDispatch } from "@/app/hooks";
import { setOpenFolder } from "@/store/phoneSlice";
import { applyHomeDrag } from "@/store/settingsSlice";
import type { ScreenRect } from "@/lib/homeIconRects";
import { newFolderId, type HomeItem } from "@/lib/homeLayout";
import { useSyncHomeLayout } from "@/components/home/useSyncHomeLayout";
import { useDragGhost } from "@/components/home/useDragGhost";
import { useDragTimers } from "@/components/home/useDragTimers";
import { findTarget, previewFor } from "@/components/home/dragTarget";
import { cancelLanding, computeDrop, createSession, ghostOf, hitKey } from "@/components/home/dragCommit";
import { targetKey, type DragTarget, type DragView, type TileHit } from "@/components/home/dragTypes";
import { GHOST_SCALE } from "@/components/home/homeTuning";
import { useReflowDwell } from "@/components/home/useReflowDwell";

export interface HomeDragDeps {
  layout: HomeItem[];
  dockApps: string[];
  pageRef: RefObject<number>;
  pageCount: number;
  goTo: (page: number) => void;
  openFolderId: string | null;
  folderPageRef: RefObject<number>;
  folderName: string;
  resetFolderPage: () => void;
}

/** One drag controller for grid, dock and the open folder: ghost, targets, reflow preview, drop. */
export function useHomeDrag(deps: HomeDragDeps) {
  "use no memo";
  const dispatch = useAppDispatch();
  const sync = useSyncHomeLayout();
  const ghost = useDragGhost();
  const [view, setView] = useState<DragView | null>(null);
  const viewRef = useRef<DragView | null>(null);
  const depsRef = useRef(deps);
  const folderRef = useRef(deps.openFolderId);
  const folderEntered = useRef(false);
  const grab = useRef({ x: 0, y: 0 });
  const raf = useRef(0);
  const tick = useRef<() => void>(() => {});

  useEffect(() => {
    depsRef.current = deps;
    if (!viewRef.current) folderRef.current = deps.openFolderId;
  });

  const commit = (next: DragView | null) => {
    viewRef.current = next;
    setView(next);
  };

  const schedule = () => {
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      tick.current();
    });
  };

  const dwell = useReflowDwell(() => schedule());
  const timers = useDragTimers({
    onArm: () => {
      const v = viewRef.current;
      if (v && !v.landing && v.target.kind === "icon") commit({ ...v, armed: true });
    },
    onOpenFolder: (id) => {
      folderRef.current = id;
      folderEntered.current = false;
      depsRef.current.resetFolderPage();
      dispatch(setOpenFolder(id));
      schedule();
    },
    onEdgeFlip: (dir) => {
      const d = depsRef.current;
      const next = d.pageRef.current + dir;
      if (next < 0 || next >= d.pageCount) return;
      d.goTo(next);
      schedule();
    },
  });

  const applyTarget = (v: DragView, target: DragTarget) => {
    timers.clearFolder();
    if (target.kind === "icon") timers.armFolder(target.id, target.action === "add");
    commit({ ...v, ...previewFor(v, target), armed: false });
  };

  const compute = () => {
    const v = viewRef.current;
    if (!v || v.landing) return;
    const d = depsRef.current;
    const openId = folderRef.current;
    const folder = d.layout.find((i) => i.type === "folder" && i.id === openId);
    const count = folder?.type === "folder" ? folder.apps.filter((a) => a !== v.session.item.id).length : 0;
    const target = findTarget({
      session: v.session,
      gx: ghost.gx.get(),
      gy: ghost.gy.get(),
      gw: ghost.size.current.w,
      gh: ghost.size.current.h,
      page: d.pageRef.current,
      shown: v.others,
      folder: openId ? { page: d.folderPageRef.current, count } : null,
    });
    if (openId && target === null) {
      if (!folderEntered.current) {
        if (v.target.kind !== "none") commit({ ...v, target: { kind: "none" }, cell: null });
        return;
      }
      folderRef.current = null;
      dispatch(setOpenFolder(null));
      schedule();
      return;
    }
    if (openId) folderEntered.current = true;
    const resolved = target ?? { kind: "none" as const };
    if (targetKey(resolved) === targetKey(v.target)) return dwell.clear();
    if (dwell.holds(v, resolved)) return;
    dwell.clear();
    applyTarget(v, resolved);
  };

  useEffect(() => {
    tick.current = compute;
  });

  const lift = (hit: TileHit, rect: ScreenRect) => ghost.lift(ghostOf(hit, rect), hitKey(hit), rect);

  const unlift = () => {
    if (!viewRef.current) ghost.unlift();
  };

  /** The lifted tile's item was removed from the menu: the copy just goes. */
  const discardLift = () => {
    if (viewRef.current) return;
    ghost.takeLift();
    ghost.hide();
  };

  const start = (hit: TileHit, rect: ScreenRect, p: { x: number; y: number }) => {
    const d = depsRef.current;
    const session = createSession(hit, d.layout, d.dockApps, d.pageRef.current);
    if (ghost.takeLift()) ghost.scaleTo(GHOST_SCALE);
    else ghost.show(ghostOf(hit, rect), hitKey(hit), rect, GHOST_SCALE);
    grab.current = { x: p.x - rect.x, y: p.y - rect.y };
    folderEntered.current = hit.kind === "folderApp";
    folderRef.current = d.openFolderId;
    commit({ session, target: { kind: "none" }, others: session.base, cell: null, armed: false, landing: false });
    schedule();
  };

  const move = (p: { x: number; y: number }) => {
    if (!viewRef.current || viewRef.current.landing) return;
    ghost.follow(p.x - grab.current.x, p.y - grab.current.y);
    timers.edge(folderRef.current ? null : p.x);
    schedule();
  };

  const finish = () => {
    commit(null);
    ghost.hide();
  };

  const cancel = () => {
    const v = viewRef.current;
    timers.clearAll();
    dwell.clear();
    if (!v || v.landing) return;
    const d = depsRef.current;
    const back = cancelLanding(v.session, d.layout, folderRef.current, d.pageRef.current);
    if (back.page !== d.pageRef.current) d.goTo(back.page);
    commit({ ...v, landing: true });
    ghost.flyTo(back.rect, back.scale, finish);
  };

  const end = () => {
    const held = dwell.take();
    if (held && viewRef.current && !viewRef.current.landing) applyTarget(viewRef.current, held);
    const v = viewRef.current;
    timers.clearAll();
    if (!v || v.landing) return;
    const d = depsRef.current;
    const result = computeDrop(v, { openFolderId: folderRef.current, newFolderId: newFolderId(), folderName: d.folderName });
    if (!result) return cancel();
    dispatch(applyHomeDrag({ layout: result.layout, dockApps: result.dockApps }));
    sync();
    commit({ ...v, landing: true });
    ghost.flyTo(result.rect, result.scale, () => {
      finish();
      if (!result.openFolderId) return;
      depsRef.current.resetFolderPage();
      dispatch(setOpenFolder(result.openFolderId));
    });
  };

  return { view, viewRef, ghost, lift, unlift, discardLift, start, move, end, cancel, refresh: schedule };
}
