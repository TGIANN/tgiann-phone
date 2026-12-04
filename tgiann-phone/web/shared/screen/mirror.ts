import { record, type eventWithTime } from "rrweb";

/* Show phone nearby, recording side: the phone page records its DOM changes (rrweb) and the viewers rebuild the same DOM with the
 * same stylesheets, so the cost is per change, not per frame. App pages in iframes (another origin) record
 * themselves while the phone asks them to and post their part up; rrweb stitches it in. */

export interface PhoneRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const RECT_TAG = "phoneRect";
const FLUSH_MS = 120;
const RECT_CHECK_MS = 500;
const CHILD_PING = "tgiann-mirror:ping";
const CHILD_PING_MS = 1500;
const CHILD_TIMEOUT_MS = 5000;
/** Batches bigger than this (characters) travel gzipped. */
const PACK_FROM = 4096;

const SAMPLING = {
  mousemove: false,
  mouseInteraction: false,
  scroll: 150,
  media: 800,
  input: "last",
} as const;

export interface MirrorRecorder {
  /** Fresh full picture (a viewer joined). */
  snapshot: () => void;
  stop: () => void;
}

/**
 * rrweb treats a page whose window.parent is not itself as an app frame and posts its events up instead of emitting
 * them. Every FiveM NUI page sits in the game's root frame, so the phone page looks like one: it is shown as the top
 * frame only while rrweb starts (it reads window.parent once, at start).
 */
function asTopFrame<T>(start: () => T): T {
  const own = Object.getOwnPropertyDescriptor(window, "parent");
  try {
    Object.defineProperty(window, "parent", {
      value: window,
      configurable: true,
      writable: true,
    });
  } catch {
    return start();
  }
  try {
    return start();
  } finally {
    if (own) Object.defineProperty(window, "parent", own);
    else delete (window as { parent?: Window }).parent;
  }
}

/** Records this page; `emit` gets a batch every ~120 ms, `rect` says where the phone screen is. */
export function startMirror(
  emit: (events: eventWithTime[]) => void,
  rect: () => PhoneRect | null,
): MirrorRecorder {
  let buffer: eventWithTime[] = [];
  let lastRect = "";
  const sendRect = (force: boolean) => {
    const value = rect();
    const key = value ? `${value.x}|${value.y}|${value.w}|${value.h}` : "";
    if (!value || (!force && key === lastRect)) return;
    lastRect = key;
    if (stopRecord) record.addCustomEvent(RECT_TAG, value);
  };
  const stopRecord = asTopFrame(() =>
    record({
      emit: (event) => {
        buffer.push(event);
      },
      recordCrossOriginIframes: true,
      inlineStylesheet: false,
      collectFonts: false,
      recordCanvas: false,
      blockSelector: "[data-mirror-hide]",
      maskInputOptions: { password: true },
      sampling: SAMPLING,
    }),
  );
  sendRect(true);
  const pingFrames = () => {
    for (const frame of document.querySelectorAll("iframe"))
      frame.contentWindow?.postMessage({ type: CHILD_PING }, "*");
  };
  pingFrames();
  const flush = window.setInterval(() => {
    if (buffer.length === 0) return;
    const batch = buffer;
    buffer = [];
    emit(batch);
  }, FLUSH_MS);
  const rectTimer = window.setInterval(() => sendRect(false), RECT_CHECK_MS);
  const pingTimer = window.setInterval(pingFrames, CHILD_PING_MS);
  return {
    snapshot: () => {
      if (!stopRecord) return;
      record.takeFullSnapshot(true);
      sendRect(true);
    },
    stop: () => {
      stopRecord?.();
      window.clearInterval(flush);
      window.clearInterval(rectTimer);
      window.clearInterval(pingTimer);
      buffer = [];
    },
  };
}

/** App page inside the phone: records itself only while the phone shares and keeps asking for it. */
export function installMirrorChild() {
  if (window.parent === window) return;
  let stop: (() => void) | undefined;
  let lastPing = 0;
  let watchdog = 0;
  window.addEventListener("message", (e) => {
    if (
      e.source !== window.parent ||
      (e.data as { type?: string } | null)?.type !== CHILD_PING
    )
      return;
    lastPing = Date.now();
    if (stop) return;
    stop = record({
      recordCrossOriginIframes: true,
      inlineStylesheet: false,
      collectFonts: false,
      recordCanvas: false,
      blockSelector: "[data-mirror-hide]",
      maskInputOptions: { password: true },
      sampling: SAMPLING,
    });
    watchdog = window.setInterval(() => {
      if (Date.now() - lastPing < CHILD_TIMEOUT_MS) return;
      stop?.();
      stop = undefined;
      window.clearInterval(watchdog);
    }, CHILD_PING_MS);
  });
}

/** Batch as text for the NUI / server hop: plain JSON, or gzip + base64 when big. */
export async function packEvents(
  events: eventWithTime[],
): Promise<{ data: string; packed: boolean }> {
  const json = JSON.stringify(events);
  if (json.length < PACK_FROM || typeof CompressionStream === "undefined")
    return { data: json, packed: false };
  const gz = new Blob([json])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(gz).arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { data: btoa(binary), packed: true };
}

export type { eventWithTime };
