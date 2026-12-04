import { DOCK_MAX } from "@/store/settingsTypes";
import { pageOfCell, type HomeItem } from "@/lib/homeLayout";
import { DOCK, ICON, WIDGET_BLEED, cellAtPoint, dockIndexAt, folderSlotAt, iconCoreHit } from "@/lib/homeGeometry";
import { placeItem } from "@/lib/homeReflow";
import type { DragSession, DragTarget, DragView } from "@/components/home/dragTypes";

interface TargetInput {
  session: DragSession;
  /** Ghost box top-left and size, screen units. */
  gx: number;
  gy: number;
  gw: number;
  gh: number;
  page: number;
  /** Grid as currently shown (hover tests use what the player sees). */
  shown: HomeItem[];
  /** Open folder panel: its page and app count without the dragged app. */
  folder: { page: number; count: number } | null;
}

/** Drop target under the ghost; null when an open folder panel was left. */
export function findTarget({ session, gx, gy, gw, gh, page, shown, folder }: TargetInput): DragTarget | null {
  const item = session.item;
  const cx = gx + gw / 2;
  const cy = gy + gh / 2;

  if (folder) {
    const index = folderSlotAt(cx, cy, folder.page, folder.count);
    return index === null ? null : { kind: "folder", index };
  }

  if (item.type === "app" && session.dockBase.length < DOCK_MAX && cy >= DOCK.y - 16) {
    return { kind: "dock", index: dockIndexAt(cx, session.dockBase.length + 1) };
  }

  if (item.type === "app") {
    const under = shown.find((o) => o.type !== "widget" && pageOfCell(o.cell) === page && iconCoreHit(o.cell, cx, cy));
    if (under) return { kind: "icon", id: under.id, action: under.type === "folder" ? "add" : "create" };
  }

  const ax = item.type === "widget" ? gx + WIDGET_BLEED + ICON / 2 : cx;
  const ay = item.type === "widget" ? gy + ICON / 2 : cy;
  const cell = cellAtPoint(page, ax, ay);
  return cell === null ? { kind: "none" } : { kind: "cell", cell };
}

/** Grid shown for a target: a cell reflows the page (or turns invalid when full), the dock
 *  closes the grid gap, hover targets keep what is on screen. */
export function previewFor(v: DragView, target: DragTarget): Pick<DragView, "target" | "others" | "cell"> {
  if (target.kind === "cell") {
    const placed = placeItem(v.session.base, v.session.item, target.cell);
    return placed ? { target, others: placed.others, cell: placed.cell } : { target: { kind: "none" }, others: v.others, cell: null };
  }
  return { target, others: target.kind === "dock" ? v.session.base : v.others, cell: null };
}
