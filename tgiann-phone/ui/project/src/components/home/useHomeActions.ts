import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openApp, setAppSwitcher, setHomeEditMode, setLaunchOrigin, setOpenFolder } from "@/store/phoneSlice";
import { disbandFolder, hideApp, hideWidget, resizeWidget } from "@/store/settingsSlice";
import { selectLaunchableSet } from "@/store/appsSelectors";
import type { ScreenRect } from "@/lib/homeIconRects";
import { getWidgetMeta, type WidgetSize } from "@/lib/widgets";
import { useSyncHomeLayout } from "@/components/home/useSyncHomeLayout";
import type { HomeMenuActions, HomeMenuState } from "@/components/home/HomeContextMenu";
import type { HomeHit, TileHit } from "@/components/home/dragTypes";

interface ActionDeps {
  editMode: boolean;
  resetFolderPage: () => void;
  lift: (hit: TileHit, rect: ScreenRect) => void;
  unlift: () => void;
  discardLift: () => void;
}

/** Home screen commands: launch, folders, removal, the long-press menu. */
export function useHomeActions({ editMode, resetFolderPage, lift, unlift, discardLift }: ActionDeps) {
  const dispatch = useAppDispatch();
  const launchable = useAppSelector(selectLaunchableSet);
  const sync = useSyncHomeLayout();
  const [menu, setMenu] = useState<HomeMenuState | null>(null);
  const [renaming, setRenaming] = useState(false);

  const launch = (tileId: string, rect: ScreenRect | null) => {
    if (!launchable.has(tileId)) return;
    dispatch(setLaunchOrigin(rect));
    dispatch(openApp(tileId));
    fetchNui("appOpened", { app: tileId }).catch(() => {});
  };

  const openFolder = (id: string, rename = false) => {
    resetFolderPage();
    setRenaming(rename);
    dispatch(setOpenFolder(id));
  };

  const closeFolder = () => {
    setRenaming(false);
    dispatch(setOpenFolder(null));
  };

  const removeTile = (kind: "app" | "folder", id: string) => {
    dispatch(kind === "app" ? hideApp(id) : disbandFolder(id));
    sync();
  };

  const removeWidget = (id: string) => {
    dispatch(hideWidget(id));
    sync();
  };

  const onTap = (hit: HomeHit, rect: ScreenRect | null) => {
    if (hit.kind === "grid") {
      if (hit.item.type === "folder") openFolder(hit.item.id);
      else if (hit.item.type === "app" && !editMode) launch(hit.item.id, rect);
      else if (hit.item.type === "widget" && !editMode) {
        const app = getWidgetMeta(hit.item.id)?.app;
        if (app) launch(app, rect);
      }
    } else if (hit.kind === "dock") {
      if (!editMode) launch(hit.appId, rect);
    } else if (hit.kind === "folderApp") {
      if (editMode) return;
      closeFolder();
      launch(hit.appId, rect);
    } else if (hit.kind === "backdrop") closeFolder();
    else if (hit.kind === "wall" && editMode) dispatch(setHomeEditMode(false));
  };

  const showMenu = (hit: TileHit, rect: ScreenRect) => {
    setMenu({ hit, rect });
    lift(hit, rect);
  };

  const closeMenu = () => {
    setMenu(null);
    unlift();
  };

  /** Hold turned into a drag: the menu goes, the lifted tile stays under the pointer. */
  const menuToDrag = () => {
    setMenu(null);
    dispatch(setHomeEditMode(true));
  };

  const menuActions: HomeMenuActions = {
    onEdit: () => dispatch(setHomeEditMode(true)),
    onRemoveApp: (id) => {
      discardLift();
      removeTile("app", id);
    },
    onRemoveFolder: (id) => {
      discardLift();
      removeTile("folder", id);
    },
    onRenameFolder: (id) => openFolder(id, true),
    onRemoveWidget: (id) => {
      discardLift();
      removeWidget(id);
    },
    onResizeWidget: (id: string, size: WidgetSize) => {
      dispatch(resizeWidget({ id, size }));
      sync();
    },
  };

  return {
    menu,
    renaming,
    setRenaming,
    launch,
    openFolder,
    closeFolder,
    removeTile,
    removeWidget,
    onTap,
    showMenu,
    closeMenu,
    menuToDrag,
    menuActions,
    openSwitcher: () => dispatch(setAppSwitcher(true)),
    enterEdit: () => dispatch(setHomeEditMode(true)),
  };
}
