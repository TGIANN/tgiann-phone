import type { ScreenRect } from "@/lib/homeIconRects";
import type { HomeFolderItem, HomeItem } from "@/lib/homeLayout";
import { FOLDER_PAGE_SIZE, dockSlotRect, folderTileRect, itemRect } from "@/lib/homeGeometry";
import type { HomeHit, TileHit } from "@/components/home/dragTypes";

export interface HitWorld {
  layout: HomeItem[];
  dockApps: string[];
  folder: HomeFolderItem | null;
}

/** Reads the tile a pointer went down on from its data attributes. */
export function readHit(target: Element | null, world: HitWorld): { hit: HomeHit; el: HTMLElement | null } {
  const el = target?.closest<HTMLElement>("[data-hit]") ?? null;
  if (!el) return { hit: { kind: "wall" }, el: null };
  const id = el.dataset.id ?? "";
  switch (el.dataset.hit) {
    case "grid": {
      const widget = el.dataset.widget !== undefined;
      const item = world.layout.find((i) => i.id === id && (i.type === "widget") === widget);
      return item ? { hit: { kind: "grid", item }, el } : { hit: { kind: "wall" }, el: null };
    }
    case "dock": {
      const index = world.dockApps.indexOf(id);
      return index === -1 ? { hit: { kind: "wall" }, el: null } : { hit: { kind: "dock", appId: id, index }, el };
    }
    case "folder": {
      const index = world.folder?.apps.indexOf(id) ?? -1;
      if (!world.folder || index === -1) return { hit: { kind: "panel" }, el: null };
      return { hit: { kind: "folderApp", folderId: world.folder.id, appId: id, index }, el };
    }
    case "panel":
      return { hit: { kind: "panel" }, el: null };
    case "backdrop":
      return { hit: { kind: "backdrop" }, el: null };
    default:
      return { hit: { kind: "wall" }, el: null };
  }
}

export function isTileHit(hit: HomeHit): hit is TileHit {
  return hit.kind === "grid" || hit.kind === "dock" || hit.kind === "folderApp";
}

/** Screen rect of a tile hit, pure layout math (grid items on the current page). */
export function hitRect(hit: TileHit, dockCount: number): ScreenRect {
  if (hit.kind === "grid") return itemRect(hit.item);
  if (hit.kind === "dock") return dockSlotRect(hit.index, dockCount);
  return folderTileRect(hit.index % FOLDER_PAGE_SIZE);
}
