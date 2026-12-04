import { useEffect } from "react";
import { setHomeIconRects, type ScreenRect } from "@/lib/homeIconRects";
import { pageOfCell, type HomeItem } from "@/lib/homeLayout";
import { FOLDER_PAGE_SIZE, dockSlotRect, folderTileRect, iconRect } from "@/lib/homeGeometry";

/** Publishes where every visible app icon sits (screen units) for the launch / close zoom. */
export function useHomeIconRects(layout: HomeItem[], dockApps: string[], page: number, openFolderId: string | null, folderPage: number) {
  useEffect(() => {
    const rects = new Map<string, ScreenRect>();
    for (const item of layout) {
      if (item.type === "widget" || pageOfCell(item.cell) !== page) continue;
      if (item.type === "app") rects.set(item.id, iconRect(item.cell));
      else if (item.id !== openFolderId) item.apps.forEach((id) => rects.set(id, iconRect(item.cell)));
    }
    const open = layout.find((i) => i.type === "folder" && i.id === openFolderId);
    if (open?.type === "folder") {
      open.apps.forEach((id, i) => {
        if (Math.floor(i / FOLDER_PAGE_SIZE) === folderPage) rects.set(id, folderTileRect(i % FOLDER_PAGE_SIZE));
      });
    }
    dockApps.forEach((id, i) => rects.set(id, dockSlotRect(i, dockApps.length)));
    setHomeIconRects(rects);
  }, [layout, dockApps, page, openFolderId, folderPage]);
}
