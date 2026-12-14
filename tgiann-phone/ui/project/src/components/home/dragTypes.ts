import type { ScreenRect } from "@/lib/homeIconRects";
import type { HomeItem } from "@/lib/homeLayout";
import type { WidgetSize } from "@/lib/widgets";

/** What a pointer went down on (read from the tile's data attributes). */
export type HomeHit =
  | { kind: "grid"; item: HomeItem }
  | { kind: "dock"; appId: string; index: number }
  | { kind: "folderApp"; folderId: string; appId: string; index: number }
  | { kind: "panel" }
  | { kind: "backdrop" }
  | { kind: "wall" };

export type TileHit = Extract<HomeHit, { kind: "grid" | "dock" | "folderApp" }>;

export type DragOrigin =
  | { kind: "grid"; cell: number }
  | { kind: "dock"; index: number }
  | { kind: "folder"; folderId: string; index: number };

export interface DragSession {
  /** The dragged item; dock and folder apps are wrapped as app items. */
  item: HomeItem;
  origin: DragOrigin;
  originRect: ScreenRect;
  originPage: number;
  /** Grid without the dragged item (its source folder already shrunk). */
  base: HomeItem[];
  /** Dock without the dragged app. */
  dockBase: string[];
}

export type DragTarget =
  | { kind: "none" }
  | { kind: "cell"; cell: number }
  | { kind: "icon"; id: string; action: "create" | "add" }
  | { kind: "dock"; index: number }
  | { kind: "folder"; index: number };

/** Render state while a drag or its landing runs. */
export interface DragView {
  session: DragSession;
  target: DragTarget;
  /** Grid shown under the ghost. */
  others: HomeItem[];
  /** Landing cell of a valid cell target. */
  cell: number | null;
  /** Folder-plate armed on the hovered icon. */
  armed: boolean;
  /** Ghost flying to its slot: the store already holds the result. */
  landing: boolean;
}

export interface GhostVisual {
  kind: "app" | "folder" | "widget";
  id: string;
  apps?: string[];
  size?: WidgetSize;
  w: number;
  h: number;
}

export function targetKey(t: DragTarget): string {
  switch (t.kind) {
    case "cell":
      return `c${t.cell}`;
    case "icon":
      return `i${t.id}`;
    case "dock":
      return `d${t.index}`;
    case "folder":
      return `f${t.index}`;
    default:
      return "n";
  }
}
