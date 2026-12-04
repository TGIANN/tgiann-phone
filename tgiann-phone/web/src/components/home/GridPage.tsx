import { memo } from "react";
import { useAppSelector } from "@/app/hooks";
import { selectBadgeCounts, sumBadges } from "@/store/notifSelectors";
import { getAppMeta } from "@/lib/apps";
import { getWidgetMeta } from "@/lib/widgets";
import { itemKey, spanOf, type HomeItem } from "@/lib/homeLayout";
import { SCREEN_W, iconRect, widgetRect } from "@/lib/homeGeometry";
import { useLang } from "@/hooks/useLang";
import HomeTile, { type TileHover } from "@/components/home/tiles/HomeTile";
import WidgetTile from "@/components/home/tiles/WidgetTile";

interface GridPageProps {
  page: number;
  items: HomeItem[];
  editMode: boolean;
  jiggle: boolean;
  hiddenKey: string | null;
  hoverId: string | null;
  hover: TileHover;
  darkLabel: boolean;
  onRemoveTile: (kind: "app" | "folder", id: string, source: "grid" | "dock" | "folder") => void;
  onRemoveWidget: (id: string) => void;
}

/** One 4x6 page of the home grid, a full screen wide inside the pager track. */
function GridPage({ page, items, editMode, jiggle, hiddenKey, hoverId, hover, darkLabel, onRemoveTile, onRemoveWidget }: GridPageProps) {
  const t = useLang();
  const removeLabel = t("UI_HOME_REMOVE");
  const badges = useAppSelector(selectBadgeCounts);
  const showLabels = useAppSelector((s) => s.settings.showAppLabels);

  return (
    <div className="absolute inset-y-0 w-[calc(var(--u)*390)]" style={{ left: `calc(var(--u) * ${page * SCREEN_W})` }}>
      {items.map((item) => {
        const hidden = hiddenKey === itemKey(item);
        if (item.type === "widget") {
          const r = widgetRect(item.cell, spanOf(item));
          const meta = getWidgetMeta(item.id);
          return (
            <WidgetTile
              key={itemKey(item)}
              id={item.id}
              size={item.size ?? meta?.sizes[0] ?? "small"}
              label={meta ? t(meta.label) : ""}
              x={r.x}
              y={r.y}
              w={r.w}
              h={r.h}
              editMode={editMode}
              jiggle={jiggle}
              hidden={hidden}
              darkLabel={darkLabel}
              removeLabel={removeLabel}
              onRemove={onRemoveWidget}
            />
          );
        }
        const r = iconRect(item.cell);
        return (
          <HomeTile
            key={itemKey(item)}
            kind={item.type}
            id={item.id}
            apps={item.type === "folder" ? item.apps : undefined}
            label={item.type === "folder" ? item.name || t("UI_HOME_FOLDER_DEFAULT") : getAppMeta(item.id).label}
            x={r.x}
            y={r.y}
            source="grid"
            showLabel={showLabels}
            editMode={editMode}
            jiggle={jiggle}
            hidden={hidden}
            hover={hoverId === item.id ? hover : "none"}
            darkLabel={darkLabel}
            badge={item.type === "folder" ? sumBadges(badges, item.apps) : (badges[item.id] ?? 0)}
            removeLabel={removeLabel}
            onRemove={onRemoveTile}
          />
        );
      })}
    </div>
  );
}

export default memo(GridPage);
