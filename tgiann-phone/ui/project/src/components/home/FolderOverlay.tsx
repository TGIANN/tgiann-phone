import { useDeferredValue } from "react";
import { motion, type MotionStyle, type MotionValue } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { selectBadgeCounts } from "@/store/notifSelectors";
import { getAppMeta } from "@/lib/apps";
import type { HomeFolderItem } from "@/lib/homeLayout";
import {
  FOLDER_PAGE_SIZE,
  FOLDER_PANEL,
  folderTileRect,
} from "@/lib/homeGeometry";
import { useBlurFx } from "@/hooks/useBlurFx";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import HomeTile from "@/components/home/tiles/HomeTile";
import FolderTitle from "@/components/home/FolderTitle";
import PageDots from "@/components/home/PageDots";
import { TgiGlass } from "@/components/glass/TgiGlass";

interface FolderOverlayProps {
  folder: HomeFolderItem;
  open: boolean;
  /** Apps as shown (drag preview), and the open slot of a hovering app. */
  apps: string[];
  gapIndex: number | null;
  hiddenKey: string | null;
  editMode: boolean;
  jiggle: boolean;
  renaming: boolean;
  onRenamingChange: (renaming: boolean) => void;
  page: number;
  pagerX: MotionValue<string>;
  onSelectPage: (page: number) => void;
  panelTransform: MotionValue<string>;
  panelOpacity: MotionValue<number>;
  contentOpacity: MotionValue<number>;
  onRemove: (
    kind: "app" | "folder",
    id: string,
    source: "grid" | "dock" | "folder",
  ) => void;
}

const SHADOW = "0 calc(var(--u)*16) calc(var(--u)*40) rgba(0,0,0,0.25)";

/** Open folder: glass panel grown out of its icon, 3x3 pages of full icons, inline title rename. */
export default function FolderOverlay(props: FolderOverlayProps) {
  const { folder, open, apps, gapIndex, hiddenKey, page } = props;
  const editMode = useDeferredValue(props.editMode);
  const jiggle = useDeferredValue(props.jiggle);
  const blurFx = useBlurFx();
  const t = useLang();
  const light = useAppSelector((s) => s.phone.wallpaperTone.body) === "dark";
  const count = apps.length + (gapIndex === null ? 0 : 1);
  const pages = Math.max(1, Math.ceil(count / FOLDER_PAGE_SIZE));
  const tint = light
    ? blurFx
      ? "rgba(255,255,255,0.35)"
      : "rgba(235,236,240,0.9)"
    : blurFx
      ? "rgba(255,255,255,0.14)"
      : "rgba(58,60,68,0.94)";
  const removeLabel = t("UI_HOME_REMOVE");
  const badges = useAppSelector(selectBadgeCounts);
  const showLabels = useAppSelector((s) => s.settings.showAppLabels);

  return (
    <div
      className={cn("absolute inset-0 z-30", !open && "pointer-events-none")}
    >
      <div data-hit="backdrop" className="absolute inset-0" />
      <motion.div
        className={cn(
          "pointer-events-none absolute inset-0",
          open && "[&>*]:pointer-events-auto",
        )}
        style={{ opacity: props.contentOpacity }}
      >
        <FolderTitle
          key={folder.id}
          folderId={folder.id}
          name={folder.name}
          editing={props.renaming}
          onEditingChange={props.onRenamingChange}
        />
      </motion.div>
      <TgiGlass
        as={motion.div}
        blur={30}
        rim
        data-hit="panel"
        className={cn("absolute overflow-hidden")}
        style={
          {
            left: `calc(var(--u) * ${FOLDER_PANEL.x})`,
            top: `calc(var(--u) * ${FOLDER_PANEL.y})`,
            width: `calc(var(--u) * ${FOLDER_PANEL.w})`,
            height: `calc(var(--u) * ${FOLDER_PANEL.h})`,
            borderRadius: `calc(var(--u) * ${FOLDER_PANEL.r})`,
            background: tint,
            boxShadow: SHADOW,
            transform: props.panelTransform,
            opacity: props.panelOpacity,
            "--bb-r": `calc(var(--u) * ${FOLDER_PANEL.r})`,
          } as unknown as MotionStyle
        }
      >
        <motion.div
          className="absolute inset-0"
          style={{ opacity: props.contentOpacity }}
        >
          <motion.div className="absolute inset-0" style={{ x: props.pagerX }}>
            {apps.map((id, i) => {
              const slot = gapIndex !== null && i >= gapIndex ? i + 1 : i;
              const r = folderTileRect(slot % FOLDER_PAGE_SIZE);
              const x =
                r.x -
                FOLDER_PANEL.x +
                Math.floor(slot / FOLDER_PAGE_SIZE) * FOLDER_PANEL.w;
              return (
                <HomeTile
                  key={id}
                  kind="app"
                  id={id}
                  label={getAppMeta(id).label}
                  x={x}
                  y={r.y - FOLDER_PANEL.y}
                  source="folder"
                  showLabel={showLabels}
                  editMode={editMode}
                  jiggle={jiggle}
                  hidden={hiddenKey === `app:${id}`}
                  hover="none"
                  darkLabel={light}
                  badge={badges[id] ?? 0}
                  removeLabel={removeLabel}
                  onRemove={props.onRemove}
                />
              );
            })}
          </motion.div>
        </motion.div>
      </TgiGlass>
      {pages > 1 && (
        <motion.div
          className="absolute inset-x-0 flex justify-center"
          style={{
            top: `calc(var(--u) * ${FOLDER_PANEL.y + FOLDER_PANEL.h + 14})`,
            opacity: props.contentOpacity,
          }}
        >
          <PageDots
            page={page}
            pageCount={pages}
            onSelect={props.onSelectPage}
          />
        </motion.div>
      )}
    </div>
  );
}
