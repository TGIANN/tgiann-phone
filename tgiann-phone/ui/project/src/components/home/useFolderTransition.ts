import { useEffect, useRef, useState } from "react";
import { useStore } from "react-redux";
import { animate, useMotionValue, useTransform } from "motion/react";
import type { RootState } from "@/app/store";
import { useAppDispatch } from "@/app/hooks";
import { cleanupFolders } from "@/store/settingsSlice";
import { useAnim } from "@/lib/anim";
import type { ScreenRect } from "@/lib/homeIconRects";
import { pageOfCell, type HomeItem } from "@/lib/homeLayout";
import { FOLDER_PANEL, iconRect } from "@/lib/homeGeometry";
import { useSyncHomeLayout } from "@/components/home/useSyncHomeLayout";

const PANEL_CX = FOLDER_PANEL.x + FOLDER_PANEL.w / 2;
const PANEL_CY = FOLDER_PANEL.y + FOLDER_PANEL.h / 2;

/**
 * Folder open/close on one progress value: the panel grows out of the folder icon and
 * returns into its current rect (fallback: scale 0.9 + fade), the home behind scales to
 * 0.92 under a dim. Closing unwraps single-app folders once the panel is gone.
 */
export function useFolderTransition(openFolderId: string | null, layout: HomeItem[], page: number) {
  "use no memo";
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const sync = useSyncHomeLayout();
  const [shownId, setShownId] = useState(openFolderId);
  if (openFolderId && openFolderId !== shownId) setShownId(openFolderId);
  const progress = useMotionValue(openFolderId ? 1 : 0);
  const origin = useRef<ScreenRect | null>(null);
  const openRef = useRef(openFolderId);

  const folder = shownId ? layout.find((i) => i.type === "folder" && i.id === shownId) : undefined;
  const rect = folder && pageOfCell(folder.cell) === page ? iconRect(folder.cell) : null;

  useEffect(() => {
    origin.current = rect;
  });

  useEffect(() => {
    openRef.current = openFolderId;
    const controls = animate(progress, openFolderId ? 1 : 0, {
      ...anim.homeFx.folder,
      onComplete: () => {
        if (openRef.current) return;
        setShownId(null);
        const before = store.getState().settings.homeLayout;
        dispatch(cleanupFolders());
        if (store.getState().settings.homeLayout !== before) sync();
      },
    });
    return () => controls.stop();
  }, [openFolderId, progress, anim, dispatch, store, sync]);

  const panelTransform = useTransform(progress, (v) => {
    const r = origin.current;
    if (!r) return `scale(${0.9 + 0.1 * Math.min(1, v)})`;
    const s0 = r.w / FOLDER_PANEL.w;
    const s = s0 + (1 - s0) * v;
    const dx = (r.x + r.w / 2 - PANEL_CX) * (1 - v);
    const dy = (r.y + r.h / 2 - PANEL_CY) * (1 - v);
    return `translate(calc(var(--u) * ${dx}), calc(var(--u) * ${dy})) scale(${s})`;
  });
  const panelOpacity = useTransform(progress, (v) => (origin.current ? 1 : Math.max(0, Math.min(1, v * 2))));
  const contentOpacity = useTransform(progress, [0.4, 1], [0, 1]);
  const homeScale = useTransform(progress, [0, 1], [1, 0.92]);
  const dimOpacity = useTransform(progress, [0, 1], [0, 1]);
  const backdrop = useTransform(progress, (v) => `blur(calc(var(--u) * ${(Math.max(0, Math.min(1, v)) * 24).toFixed(2)}))`);

  return { shownId, progress, panelTransform, panelOpacity, contentOpacity, homeScale, dimOpacity, backdrop };
}
