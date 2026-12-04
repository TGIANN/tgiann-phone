import { useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowDown, faArrowLeft, faArrowRight, faArrowUp, faHouse, faLayerGroup, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { u } from "@/components/pulseGeometry";
import { unitPx } from "@/components/glass/glassConfig";
import { goHome, maximizeApp, openApp, setAppSwitcher, splitApp } from "@/store/phoneSlice";
import { selectWindows } from "@/store/foldSelectors";
import { WORK_AREA, zoneAt, zoneRect, type SplitZone } from "@/lib/windows";
import { useVisibleDock } from "@/components/home/useHomeLayout";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";
import Tooltip from "@/components/Tooltip";
import WindowMenu, { type WindowMenuItem } from "@/components/fold/WindowMenu";

const RECENTS_SHOWN = 3;
const GHOST = 48;
const DRAG_START_U = 8;
const DOCK_H = 76;
const DOCK_BOTTOM = 12;
const DOCK_PAD = 8;
/** A drag let go this close to the bottom is back on the dock. */
const DOCK_ZONE = DOCK_H + DOCK_BOTTOM + DOCK_PAD;
/** Bottom strip that brings the hidden dock up under the mouse; taller than DOCK_BOTTOM so moving up never leaves the two. */
const EDGE_H = 16;
const TILE_RADIUS = 28 - DOCK_PAD;
const MENU_ROWS = 4;
const MENU_ROW_H = 40;
const RIM = "inset 0 0 0 calc(var(--u)*0.5) rgba(255,255,255,0.28), 0 calc(var(--u)*6) calc(var(--u)*20) rgba(0,0,0,0.3)";

interface DragState {
  appId: string;
  startX: number;
  startY: number;
  left: number;
  top: number;
  unit: number;
  active: boolean;
  zone: SplitZone | null;
  /** Let go back on the dock: nothing happens. */
  cancel: boolean;
}

function BarButton({ icon, label, onClick }: { icon: IconDefinition; label: string; onClick: () => void }) {
  return (
    <Tooltip label={label} side="top">
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className="flex size-[calc(var(--u)*60)] cursor-pointer items-center justify-center text-[calc(var(--u)*22)] text-white transition-colors duration-150 hover:bg-white/15"
        style={{ borderRadius: u(TILE_RADIUS) }}
      >
        <FontAwesomeIcon icon={icon} />
      </button>
    </Tooltip>
  );
}

/** Floating dock of the large screen: always up on the home screen, over an app it waits under the bottom edge. Dragging an app up over the screen opens it in a half (or the whole screen in the middle). */
export default function Taskbar() {
  const dispatch = useAppDispatch();
  const t = useLang();
  const dock = useVisibleDock();
  const recentApps = useAppSelector((s) => s.phone.recentApps);
  const windows = useAppSelector(selectWindows);
  const lightGlass = useAppSelector((s) => s.phone.wallpaperTone.body) === "dark";
  const apps = useMemo(() => [...dock, ...recentApps.filter((id) => !dock.includes(id)).slice(0, RECENTS_SHOWN)], [dock, recentApps]);
  const rootRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const [zone, setZone] = useState<SplitZone | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [menu, setMenu] = useState<{ appId: string; x: number } | null>(null);
  const inApp = windows.length > 0;
  const shown = !inApp || revealed || dragged !== null || menu !== null;
  const background = inApp ? "rgba(44,44,46,0.96)" : lightGlass ? "rgba(255,255,255,0.35)" : "rgba(60,62,70,0.62)";
  const openIn = (zone: SplitZone, icon: IconDefinition, label: string): WindowMenuItem => ({
    icon,
    label,
    run: () => {
      if (menu) dispatch(splitApp({ appId: menu.appId, zone }));
    },
  });

  const moveGhost = (s: DragState, x: number, y: number) => {
    if (ghostRef.current) ghostRef.current.style.transform = `translate(${x - s.left - (GHOST / 2) * s.unit}px, ${y - s.top - (GHOST / 2) * s.unit}px)`;
  };

  const onContextMenu = (e: React.MouseEvent, appId: string) => {
    e.preventDefault();
    const box = rootRef.current?.getBoundingClientRect();
    if (box && inApp && !windows.some((w) => w.appId === appId)) setMenu({ appId, x: (e.clientX - box.left) / unitPx() });
  };

  const onPointerDown = (e: React.PointerEvent, appId: string) => {
    const box = rootRef.current?.getBoundingClientRect();
    if (!box || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { appId, startX: e.clientX, startY: e.clientY, left: box.left, top: box.top, unit: unitPx(), active: false, zone: null, cancel: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = drag.current;
    if (!s) return;
    if (!s.active) {
      if (Math.hypot(e.clientX - s.startX, e.clientY - s.startY) < DRAG_START_U * s.unit) return;
      s.active = true;
      setDragged(s.appId);
    }
    moveGhost(s, e.clientX, e.clientY);
    const y = (e.clientY - s.top) / s.unit;
    s.cancel = y >= WORK_AREA.h - DOCK_ZONE;
    const next = s.cancel ? null : zoneAt((e.clientX - s.left) / (WORK_AREA.w * s.unit), y / WORK_AREA.h);
    if (next !== s.zone) {
      s.zone = next;
      setZone(next);
    }
  };

  const onPointerUp = () => {
    const s = drag.current;
    drag.current = null;
    if (!s) return;
    setDragged(null);
    setZone(null);
    setRevealed(false);
    if (!s.active) dispatch(openApp(s.appId));
    else if (s.zone) dispatch(splitApp({ appId: s.appId, zone: s.zone }));
    else if (!s.cancel) dispatch(maximizeApp(s.appId));
  };

  const shownZone = zone && zoneRect(zone);

  return (
    <div ref={rootRef} className="absolute inset-0 z-[15] pointer-events-none">
      {shownZone && dragged && (
        <div
          className="absolute rounded-[calc(var(--u)*18)] border-solid border-white/60 bg-white/20"
          style={{ left: u(shownZone.x + 6), top: u(shownZone.y + 6), width: u(shownZone.w - 12), height: u(shownZone.h - 12), borderWidth: u(2) }}
        />
      )}
      <div className="absolute inset-x-0 bottom-0" style={{ height: u(DOCK_ZONE) }} onPointerLeave={() => setRevealed(false)}>
        {inApp && (
          <div className="pointer-events-auto absolute inset-x-0 bottom-0 flex items-center justify-center" style={{ height: u(EDGE_H) }} onPointerEnter={() => setRevealed(true)}>
            <span className="h-[calc(var(--u)*5)] w-[calc(var(--u)*130)] rounded-full bg-[#8e8e93] transition-opacity duration-150" style={{ opacity: shown ? 0 : 1 }} />
          </div>
        )}
        <div className="absolute inset-x-0 flex justify-center" style={{ bottom: u(DOCK_BOTTOM), height: u(DOCK_H) }}>
          <div
            className="pointer-events-auto flex items-center gap-[calc(var(--u)*4)]"
            style={{
              background,
              paddingInline: u(DOCK_PAD),
              borderRadius: u(28),
              boxShadow: RIM,
              transform: shown ? "none" : `translateY(${u(DOCK_ZONE + 20)})`,
              transition: "transform 0.24s cubic-bezier(0.32, 0.72, 0, 1)",
            }}
          >
            <BarButton icon={faHouse} label={t("UI_WINDOW_HOME")} onClick={() => dispatch(goHome())} />
            <BarButton icon={faLayerGroup} label={t("UI_WINDOW_RECENTS")} onClick={() => dispatch(setAppSwitcher(true))} />
            <span className="mx-[calc(var(--u)*4)] h-[calc(var(--u)*36)] w-[calc(var(--u)*1)] bg-white/25" />
            {apps.map((id) => (
              <button
                key={id}
                type="button"
                onPointerDown={(e) => onPointerDown(e, id)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onContextMenu={(e) => onContextMenu(e, id)}
                className="relative flex size-[calc(var(--u)*60)] shrink-0 cursor-pointer touch-none items-center justify-center transition-colors duration-150 hover:bg-white/15"
                style={{ borderRadius: u(TILE_RADIUS) }}
              >
                <AppTileVisual appId={id} className="size-[calc(var(--u)*50)]" />
                {windows.some((w) => w.appId === id) && <span className="absolute bottom-[calc(var(--u)*1)] h-[calc(var(--u)*3)] w-[calc(var(--u)*14)] rounded-full bg-white" />}
              </button>
            ))}
          </div>
        </div>
      </div>
      {menu && (
        <WindowMenu
          items={[
            openIn("left", faArrowLeft, t("UI_WINDOW_OPEN_LEFT")),
            openIn("right", faArrowRight, t("UI_WINDOW_OPEN_RIGHT")),
            openIn("top", faArrowUp, t("UI_WINDOW_OPEN_TOP")),
            openIn("bottom", faArrowDown, t("UI_WINDOW_OPEN_BOTTOM")),
          ]}
          x={menu.x}
          y={WORK_AREA.h - DOCK_ZONE - MENU_ROWS * MENU_ROW_H - DOCK_PAD * 2}
          onClose={() => setMenu(null)}
        />
      )}
      {dragged && (
        <div ref={ghostRef} className="absolute top-0 left-0">
          <AppTileVisual appId={dragged} className="size-[calc(var(--u)*48)]" />
        </div>
      )}
    </div>
  );
}
