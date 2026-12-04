import type { ScreenRect } from "@/lib/homeIconRects";
import { FOLDER_NAME_MAX, itemKey, pageOfCell, spanOf, type HomeFolderItem, type HomeItem } from "@/lib/homeLayout";
import { normalizeFolders } from "@/lib/homeResolve";
import { placeItem, insertAt } from "@/lib/homeReflow";
import { FOLDER_PAGE_SIZE, dockSlotRect, folderTileRect, iconRect, itemRect, widgetRect } from "@/lib/homeGeometry";
import type { DragSession, DragView, GhostVisual, TileHit } from "@/components/home/dragTypes";

/** Session for a pointer that went down on a tile. */
export function createSession(hit: TileHit, layout: HomeItem[], dockApps: string[], page: number): DragSession {
  if (hit.kind === "grid") {
    return {
      item: hit.item,
      origin: { kind: "grid", cell: hit.item.cell },
      originRect: itemRect(hit.item),
      originPage: pageOfCell(hit.item.cell),
      base: layout.filter((i) => i !== hit.item),
      dockBase: dockApps,
    };
  }
  if (hit.kind === "dock") {
    return {
      item: { type: "app", id: hit.appId, cell: -1 },
      origin: { kind: "dock", index: hit.index },
      originRect: dockSlotRect(hit.index, dockApps.length),
      originPage: page,
      base: layout,
      dockBase: dockApps.filter((id) => id !== hit.appId),
    };
  }
  return {
    item: { type: "app", id: hit.appId, cell: -1 },
    origin: { kind: "folder", folderId: hit.folderId, index: hit.index },
    originRect: folderTileRect(hit.index % FOLDER_PAGE_SIZE),
    originPage: page,
    base: layout.map((i) => (i.type === "folder" && i.id === hit.folderId ? { ...i, apps: i.apps.filter((a) => a !== hit.appId) } : i)),
    dockBase: dockApps,
  };
}

/** Hidden-tile key of a hit (apps are unique across grid, dock and folders). */
export function hitKey(hit: TileHit): string {
  return hit.kind === "grid" ? itemKey(hit.item) : `app:${hit.appId}`;
}

export function ghostOf(hit: TileHit, rect: ScreenRect): GhostVisual {
  if (hit.kind !== "grid") return { kind: "app", id: hit.appId, w: rect.w, h: rect.h };
  const item = hit.item;
  return {
    kind: item.type,
    id: item.id,
    apps: item.type === "folder" ? item.apps : undefined,
    size: item.type === "widget" ? item.size : undefined,
    w: rect.w,
    h: rect.h,
  };
}

export interface DropResult {
  layout: HomeItem[];
  dockApps: string[];
  /** Where the ghost settles, screen units, and its final scale. */
  rect: ScreenRect;
  scale: number;
  openFolderId?: string;
}

interface DropContext {
  openFolderId: string | null;
  newFolderId: string;
  folderName: string;
}

/** Final layout for a drop, or null when the drop is invalid (the ghost returns home). */
export function computeDrop(view: DragView, ctx: DropContext): DropResult | null {
  const { session, target, others } = view;
  const item = session.item;
  const done = (layout: HomeItem[], rect: ScreenRect, scale = 1, dockApps = session.dockBase, openFolderId?: string): DropResult => ({
    layout: normalizeFolders(layout, target.kind === "folder" ? ctx.openFolderId : null),
    dockApps,
    rect,
    scale,
    openFolderId,
  });

  if (target.kind === "cell" && view.cell !== null) {
    const placed = { ...item, cell: view.cell } as HomeItem;
    const rect = item.type === "widget" ? widgetRect(view.cell, spanOf(item)) : iconRect(view.cell);
    return done([...others, placed], rect);
  }
  if (target.kind === "icon") {
    const under = others.find((o) => o.id === target.id && o.type !== "widget");
    if (!under) return null;
    if (!view.armed) {
      const placed = placeItem(others, item, under.cell);
      return placed ? done([...placed.others, { ...item, cell: placed.cell } as HomeItem], iconRect(placed.cell)) : null;
    }
    if (under.type === "folder") {
      const grown: HomeFolderItem = { ...under, apps: [...under.apps, item.id] };
      return done(others.map((o) => (o === under ? grown : o)), iconRect(under.cell), 0.3);
    }
    const folder: HomeFolderItem = {
      type: "folder",
      id: ctx.newFolderId,
      name: ctx.folderName.slice(0, FOLDER_NAME_MAX),
      apps: [under.id, item.id],
      cell: under.cell,
    };
    return done(others.map((o) => (o === under ? folder : o)), iconRect(under.cell), 0.3, session.dockBase, folder.id);
  }
  if (target.kind === "dock") {
    const dockApps = insertAt(session.dockBase, target.index, item.id);
    return done(session.base, dockSlotRect(target.index, dockApps.length), 1, dockApps);
  }
  if (target.kind === "folder" && ctx.openFolderId) {
    const layout = session.base.map((o) =>
      o.type === "folder" && o.id === ctx.openFolderId ? { ...o, apps: insertAt(o.apps, target.index, item.id) } : o
    );
    return done(layout, folderTileRect(target.index % FOLDER_PAGE_SIZE));
  }
  return null;
}

/** Where a cancelled drag flies back to, and the page to show it on. */
export function cancelLanding(session: DragSession, layout: HomeItem[], openFolderId: string | null, page: number): { rect: ScreenRect; scale: number; page: number } {
  const { origin } = session;
  if (origin.kind === "grid") return { rect: session.originRect, scale: 1, page: session.originPage };
  if (origin.kind === "folder" && openFolderId !== origin.folderId) {
    const folder = layout.find((i) => i.type === "folder" && i.id === origin.folderId);
    if (folder) return { rect: iconRect(folder.cell), scale: 0.3, page: pageOfCell(folder.cell) };
  }
  return { rect: session.originRect, scale: 1, page };
}
