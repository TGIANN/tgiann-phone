import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { useAppSelector } from "@/app/hooks";
import { selectAppEntry } from "@/store/appsSelectors";
import { formatPhoneNumber } from "@/lib/format";
import { createComponents } from "@/components/customApp/components";
import { openAppFromCustom } from "@/components/customApp/hostActions";
import { selectLbSettings } from "@/components/customApp/lbSettings";
import {
  setFrameLoaded,
  setIndicatorHidden,
  useHostState,
  type LaunchSlot,
} from "@/components/customApp/hostStore";
import {
  registerFrame,
  setFrameBootstrapped,
  unregisterFrame,
} from "@/components/customApp/frameRegistry";
import { u } from "@/components/pulseGeometry";
import { isLargeWidth } from "@/lib/paneSize";
import { focusPane } from "@/store/phoneSlice";
import { unitPx } from "@/components/glass/glassConfig";
import { PHONE_BOX_W, type PaneRect } from "@/lib/windows";
import { selectOnPane, selectPaneRect, selectUnfolded, selectWindows } from "@/store/foldSelectors";
import {
  applyDocument,
  dropGlobals,
  fixBlurFontPx,
  injectScripts,
  publishGlobals,
  setDocumentFont,
  setDocumentSize,
  type CustomAppWindowSize,
} from "@/components/customApp/bootstrap";

/** Layout width of LB's app box: bitmap-scaled apps get this CSS viewport width. */
const LB_BOX_W = 450;

/** Puts the frame's layers on the launch window's motion (window box, crop undo, app reveal); hidden (still mounted) without a window. */
function bindSlot(
  el: HTMLDivElement,
  unsquash: HTMLDivElement,
  content: HTMLDivElement,
  slot: LaunchSlot | null,
) {
  if (!slot) {
    el.style.visibility = "hidden";
    el.style.pointerEvents = "none";
    return undefined;
  }
  el.style.visibility = "visible";
  el.style.pointerEvents = slot.isPresent ? "auto" : "none";
  const offs = [
    slot.motion.attach(el, "window"),
    slot.motion.attach(unsquash, "unsquash"),
    slot.motion.attach(content, "content"),
  ];
  return () => offs.forEach((off) => off());
}

/** Width the app's own layout scales from: at most a phone, so a wider window shows more instead of bigger. */
const phoneWidth = (w: number) => Math.min(w, PHONE_BOX_W * unitPx());

function paneStyle(rect: PaneRect): React.CSSProperties {
  return { left: u(rect.x), top: u(rect.y), width: u(rect.w), height: u(rect.h), right: "auto", bottom: "auto" };
}

/** One kept custom app: its iframe stays mounted while the app is active or in recents. */
export default function CustomAppFrame({ appId }: { appId: string }) {
  const entry = useAppSelector(selectAppEntry(appId));
  const activeApp = useAppSelector((s) => s.phone.activeApp);
  const active = useAppSelector(selectOnPane(appId));
  const rect = useAppSelector(selectPaneRect(appId));
  const unfolded = useAppSelector(selectUnfolded);
  const split = useAppSelector((s) => selectUnfolded(s) && s.phone.split !== null);
  const phoneOpen = useAppSelector((s) => s.phone.open && !s.phone.peek);
  const slot = useHostState((s) => s.slots[appId]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const unsquashRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const pending = useRef(false);
  const booted = useRef(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const windowSize = useRef<CustomAppWindowSize>({ width: 390, height: 844, large: false, unfolded: false, split: false });
  const [globals] = useState(() => ({
    components: createComponents(appId),
    setApp: openAppFromCustom,
    formatPhoneNumber: (n: string) => formatPhoneNumber(n),
    getWindowSize: () => windowSize.current,
  }));
  const shown = slot !== undefined && (slot.isPresent || activeApp === null);
  // The app hears when it is on screen, so it can stop its sounds and timers in the background
  const onScreen = active && phoneOpen;

  const bootstrap = useEffectEvent(() => {
    const frame = frameRef.current;
    if (!frame || !entry) return;
    pending.current = false;
    const state = store.getState();
    publishGlobals(appId, { ...globals, settings: selectLbSettings(state) });
    try {
      applyDocument(
        frame,
        state.settings.theme,
        fixBlurFontPx(entry, phoneWidth(frame.clientWidth)),
      );
      injectScripts(frame, entry);
      frame.contentWindow?.postMessage({ type: "phone:appActive", active: onScreen }, "*");
      setDocumentSize(frame, windowSize.current.large);
      frame.contentWindow?.postMessage({ type: "phone:windowSize", ...windowSize.current }, "*");
      booted.current = true;
      setFrameBootstrapped(appId, true);
    } catch (err) {
      console.warn(
        `[tgiann-phone] custom app ${appId}: the app document is not reachable`,
        err,
      );
      setFrameLoaded(appId, true);
    }
  });

  const onFrameLoad = useEffectEvent(() => {
    booted.current = false;
    setFrameBootstrapped(appId, false);
    setFrameLoaded(appId, false);
    pending.current = true;
    // A kept app reloads in the background too (recents): it must know right away that it is not on screen
    frameRef.current?.contentWindow?.postMessage({ type: "phone:appActive", active: onScreen }, "*");
    if (selectWindows(store.getState()).some((w) => w.appId === appId)) bootstrap();
  });

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    registerFrame(appId, frame);
    const listener = () => onFrameLoad();
    frame.addEventListener("load", listener);
    return () => {
      frame.removeEventListener("load", listener);
      unregisterFrame(appId, frame);
      dropGlobals(appId);
      setFrameLoaded(appId, false);
      setIndicatorHidden(appId, false);
    };
  }, [appId]);

  useEffect(() => {
    if (active && pending.current) bootstrap();
  }, [active]);

  // A click inside an iframe never reaches the window around it: the page losing focus to this frame is the click
  const inPane = rect !== null;
  useEffect(() => {
    if (!inPane) return;
    const onBlur = () => {
      if (document.activeElement === frameRef.current) store.dispatch(focusPane(appId));
    };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [inPane, appId]);

  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage({ type: "phone:appActive", active: onScreen }, "*");
  }, [onScreen]);

  useEffect(() => {
    const frame = frameRef.current;
    if (active || !frame || document.activeElement !== frame) return;
    frame.blur();
    fetchNui("inputFocus", { focused: false }).catch(() => {});
  }, [active]);

  useEffect(() => {
    const el = wrapRef.current;
    const unsquash = unsquashRef.current;
    const content = contentRef.current;
    return el && unsquash && content
      ? bindSlot(el, unsquash, content, shown && slot ? slot : null)
      : undefined;
  }, [shown, slot]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[entries.length - 1].contentRect;
      setBox({ w: rect.width, h: rect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const unit = unitPx();
  const width = unit > 0 ? Math.round(box.w / unit) : 0;
  const height = unit > 0 ? Math.round(box.h / unit) : 0;
  useEffect(() => {
    if (width === 0) return;
    const size = { width, height, large: isLargeWidth(width), unfolded, split };
    windowSize.current = size;
    const frame = frameRef.current;
    if (!frame || !booted.current) return;
    setDocumentSize(frame, size.large);
    frame.contentWindow?.postMessage({ type: "phone:windowSize", ...size }, "*");
  }, [width, height, unfolded, split]);

  const fontPx = entry ? fixBlurFontPx(entry, phoneWidth(box.w)) : null;
  useEffect(() => {
    const frame = frameRef.current;
    if (frame && fontPx !== null && booted.current)
      setDocumentFont(frame, fontPx);
  }, [fontPx]);

  if (!entry?.ui) return null;
  const scaled = fontPx === null;
  const frameStyle: React.CSSProperties =
    scaled && box.w > 0
      ? {
          width: (LB_BOX_W * box.w) / phoneWidth(box.w),
          height: (LB_BOX_W * box.h) / phoneWidth(box.w),
          transform: `scale(${phoneWidth(box.w) / LB_BOX_W})`,
          transformOrigin: "0 0",
        }
      : { width: "100%", height: "100%" };

  return (
    <div
      ref={wrapRef}
      className="pointer-events-none invisible absolute inset-0 z-10 overflow-hidden"
      style={rect ? paneStyle(rect) : undefined}
    >
      <div ref={unsquashRef} className="absolute inset-0">
        <div ref={contentRef} className="absolute inset-0">
          <iframe
            ref={frameRef}
            src={entry.ui}
            title={entry.label}
            className="block border-0 bg-transparent"
            style={{ ...frameStyle, backfaceVisibility: "visible" }}
          />
        </div>
      </div>
    </div>
  );
}
