import { useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setAddAppSheet, setHomeEditMode, setHomePage } from "@/store/phoneSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useBlurFx } from "@/hooks/useBlurFx";
import type { HomeFolderItem } from "@/lib/homeLayout";
import { FOLDER_PAGE_SIZE, SCREEN_H, SCREEN_W, FOLDER_PANEL } from "@/lib/homeGeometry";
import { SCREEN_BLEED } from "@/components/pulseGeometry";
import { useHomeLayout, useHomeLayoutUpkeep, useHomePageCount, useHomePhoneState, useVisibleDock } from "@/components/home/useHomeLayout";
import { usePagedMotion } from "@/components/home/usePagedMotion";
import { usePageDots } from "@/components/home/usePageDots";
import { useFolderTransition } from "@/components/home/useFolderTransition";
import { useHomeDrag } from "@/components/home/useHomeDrag";
import { useHomeActions } from "@/components/home/useHomeActions";
import { useHomePointer } from "@/components/home/useHomePointer";
import { useHomeIconRects } from "@/components/home/useHomeIconRects";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import HomeContent from "@/components/home/HomeContent";
import EditBar from "@/components/home/EditBar";
import FolderOverlay from "@/components/home/FolderOverlay";
import DragGhost from "@/components/home/DragGhost";
import HomeContextMenu from "@/components/home/HomeContextMenu";
import AddAppSheet from "@/components/home/AddAppSheet";
import HomeSearch from "@/components/home/HomeSearch";
import WidgetGallerySheet from "@/components/home/WidgetGallerySheet";
import "@/components/home/homeJiggle.css";
import { selectUnfolded } from "@/store/foldSelectors";

/** Visible 390x844 canvas inside the Screen box, which bleeds SCREEN_BLEED past it under the bezel. */
const CANVAS = {
  left: `calc(var(--u) * ${SCREEN_BLEED})`,
  top: `calc(var(--u) * ${SCREEN_BLEED})`,
  width: `calc(var(--u) * ${SCREEN_W})`,
  height: `calc(var(--u) * ${SCREEN_H})`,
};

/** The only page of the large screen sits in the middle. */
const CANVAS_CENTERED = { ...CANVAS, left: `calc(var(--u) * ${SCREEN_BLEED + SCREEN_W / 2})` };

const noop = () => {};

export default function HomeScreen({ awake }: { awake: boolean }) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const t = useLang();
  const blurFx = useBlurFx();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const layout = useHomeLayout();
  const dockApps = useVisibleDock();
  const phone = useHomePhoneState();
  const jiggleOn = useAppSelector((s) => s.settings.motionLevel) !== "off" && phone.homeEditMode && awake;
  const editMode = phone.homeEditMode;
  const openFolderId = phone.openFolderId;
  const pageCount = useHomePageCount(layout, editMode);
  const dots = usePageDots();
  // Large screen: two pages side by side, so the last page is reached one step early
  const unfolded = useAppSelector(selectUnfolded);
  const pager = usePagedMotion({
    count: unfolded ? Math.max(1, pageCount - 1) : pageCount,
    width: SCREEN_W,
    initial: phone.homePage,
    onMove: dots.show,
    onSettle: (p) => {
      dispatch(setHomePage(p));
      dots.release();
    },
  });

  const openFolder = layout.find((i): i is HomeFolderItem => i.type === "folder" && i.id === openFolderId) ?? null;
  const fx = useFolderTransition(openFolderId, layout, pager.page);
  const shownFolder = layout.find((i): i is HomeFolderItem => i.type === "folder" && i.id === fx.shownId) ?? null;
  const folderPages = Math.max(1, Math.ceil((shownFolder?.apps.length ?? 0) / FOLDER_PAGE_SIZE));
  const folderPager = usePagedMotion({ count: folderPages, width: FOLDER_PANEL.w });

  const drag = useHomeDrag({
    layout,
    dockApps,
    pageRef: pager.pageRef,
    pageCount,
    goTo: pager.goTo,
    openFolderId,
    folderPageRef: folderPager.pageRef,
    folderName: t("UI_HOME_FOLDER_DEFAULT"),
    resetFolderPage: () => folderPager.reset(0),
  });
  const actions = useHomeActions({ editMode, resetFolderPage: () => folderPager.reset(0), lift: drag.lift, unlift: drag.unlift, discardLift: drag.discardLift });
  const view = drag.view;
  const live = view && !view.landing ? view : null;

  const baseFolder = live && shownFolder ? live.session.base.find((i): i is HomeFolderItem => i.type === "folder" && i.id === shownFolder.id) : null;
  const folderApps = baseFolder?.apps ?? shownFolder?.apps ?? [];
  const folderGap = live?.target.kind === "folder" ? live.target.index : null;

  const pointer = useHomePointer({
    rootRef,
    canvasRef,
    world: { layout, dockApps, folder: openFolder },
    editMode,
    menuOpen: actions.menu !== null,
    dragging: () => drag.viewRef.current !== null,
    homePager: pager,
    folderPager: openFolderId && folderPages > 1 ? folderPager : null,
    onTap: actions.onTap,
    onMenu: unfolded ? noop : actions.showMenu,
    onMenuDrag: actions.menuToDrag,
    onWallHold: unfolded ? noop : actions.enterEdit,
    onPull: actions.openSwitcher,
    onSwipe: dots.show,
    drag,
  });

  useHomeLayoutUpkeep(editMode, (map) => pager.goTo(map[pager.pageRef.current] ?? 0));
  useHomeIconRects(layout, dockApps, pager.page, openFolderId, folderPager.page);
  useHomeEscape(() => {
    if (!awake || phone.activeApp || phone.appSwitcherOpen || phone.homeSearchOpen || phone.widgetGalleryOpen) return false;
    if (live) drag.cancel();
    else if (actions.menu) actions.closeMenu();
    else if (phone.addAppSheetOpen) dispatch(setAddAppSheet(false));
    else if (openFolderId) actions.closeFolder();
    else if (editMode) dispatch(setHomeEditMode(false));
    else return false;
    return true;
  });

  const onWheel = (e: React.WheelEvent) => {
    const target = e.target as Element;
    if (!rootRef.current?.contains(target) || target.closest("[data-home-ignore]") || actions.menu) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!openFolderId) {
      pager.onWheel(delta);
      drag.refresh();
    } else if (folderPages > 1) folderPager.onWheel(delta);
  };

  const hoverTarget = live?.target.kind === "icon" && live.armed ? live.target : null;
  const hiddenKey = drag.ghost.hiddenKey;

  return (
    <div
      ref={rootRef}
      className="absolute inset-0 overflow-hidden select-none"
      onPointerDown={pointer.onPointerDown}
      onPointerDownCapture={pointer.onPointerDownCapture}
      onClickCapture={pointer.onClickCapture}
      onContextMenu={pointer.onContextMenu}
      onWheel={onWheel}
    >
      <div ref={canvasRef} className="absolute" style={unfolded && pageCount === 1 ? CANVAS_CENTERED : CANVAS}>
        <HomeContent
          scale={fx.homeScale}
          items={live ? live.others : layout}
          dockApps={live ? live.session.dockBase : dockApps}
          dockGap={live?.target.kind === "dock" ? live.target.index : null}
          pageCount={pageCount}
          page={pager.page}
          pagerX={pager.x}
          showDots={dots.visible || editMode}
          onSelectPage={(p) => pager.goTo(p)}
          editMode={editMode}
          jiggle={jiggleOn}
          hiddenKey={hiddenKey}
          hoverId={hoverTarget?.id ?? null}
          hover={hoverTarget ? (hoverTarget.action === "add" ? "add" : "create") : "none"}
          darkLabel={phone.darkLabel}
          unfolded={unfolded}
          onRemoveTile={actions.removeTile}
          onRemoveWidget={actions.removeWidget}
        />
        {shownFolder && blurFx && <motion.div className="pointer-events-none absolute -inset-[calc(var(--u)*2)] z-20 rounded-[calc(var(--screen-r)+var(--u)*2)] backdrop-blur-[calc(var(--u)*24)] [--bb-r:var(--screen-r)]" style={{ backdropFilter: fx.backdrop }} />}
        <motion.div className="pointer-events-none absolute -inset-[calc(var(--u)*2)] z-20 bg-[rgba(0,0,0,0.25)]" style={{ opacity: fx.dimOpacity }} />
        <EditBar visible={editMode && !openFolderId} />
        {shownFolder && (
          <FolderOverlay
            folder={shownFolder}
            open={openFolderId === shownFolder.id}
            apps={folderApps}
            gapIndex={folderGap}
            hiddenKey={hiddenKey}
            editMode={editMode}
            jiggle={jiggleOn}
            renaming={actions.renaming}
            onRenamingChange={actions.setRenaming}
            page={folderPager.page}
            pagerX={folderPager.x}
            onSelectPage={(p) => folderPager.goTo(p)}
            panelTransform={fx.panelTransform}
            panelOpacity={fx.panelOpacity}
            contentOpacity={fx.contentOpacity}
            onRemove={actions.removeTile}
          />
        )}
        <AnimatePresence>
          {actions.menu && <motion.div key="menu-dim" {...anim.homeMenuDim} className="pointer-events-none absolute -inset-[calc(var(--u)*2)] z-[35] bg-[rgba(0,0,0,0.22)]" />}
        </AnimatePresence>
        <DragGhost visual={drag.ghost.visual} gx={drag.ghost.gx} gy={drag.ghost.gy} gs={drag.ghost.gs} />
        <HomeContextMenu menu={actions.menu} onClose={actions.closeMenu} {...actions.menuActions} />
        <div data-home-ignore="" className="contents">
          {awake && <HomeSearch />}
          {awake && <WidgetGallerySheet />}
        </div>
      </div>
      <AddAppSheet open={phone.addAppSheetOpen && editMode && awake} onClose={() => dispatch(setAddAppSheet(false))} />
    </div>
  );
}
