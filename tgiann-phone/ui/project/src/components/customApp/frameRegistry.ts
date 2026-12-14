import { setFrameKeepAlive } from "@/components/customApp/frameKeepAlive";

interface FrameRecord {
  el: HTMLIFrameElement;
  /** The current document got the bootstrap (globals, bridge script, styles). */
  bootstrapped: boolean;
}

const frames = new Map<string, FrameRecord>();
/** Messages for an app whose page is not ready yet (notification taps that open the app). */
const pending = new Map<string, unknown[]>();

export function registerFrame(id: string, el: HTMLIFrameElement) {
  frames.set(id, { el, bootstrapped: false });
}

export function unregisterFrame(id: string, el: HTMLIFrameElement) {
  if (frames.get(id)?.el !== el) return;
  frames.delete(id);
  setFrameKeepAlive(id, false);
}

export function setFrameBootstrapped(id: string, bootstrapped: boolean) {
  const record = frames.get(id);
  if (record) record.bootstrapped = bootstrapped;
}

export const getFrame = (id: string) => frames.get(id)?.el ?? null;

/** App id of the mounted iframe whose window sent a message. */
export function frameIdForSource(
  source: MessageEventSource | null,
): string | null {
  if (!source) return null;
  for (const [id, record] of frames)
    if (record.el.contentWindow === source) return id;
  return null;
}

/** Posts into one app's iframe, or every mounted one for "any". Never posts null (LB listeners read data.type unguarded). */
export function postToFrames(id: string, message: unknown) {
  if (message === null || message === undefined) return;
  for (const [frameId, record] of frames) {
    if (id !== "any" && frameId !== id) continue;
    record.el.contentWindow?.postMessage(message, "*");
  }
}

export function forEachBootstrapped(
  fn: (id: string, el: HTMLIFrameElement) => void,
) {
  for (const [id, record] of frames) if (record.bootstrapped) fn(id, record.el);
}

/** Posts once the app's page reached componentsLoaded; queued until then. */
export function postWhenReady(id: string, message: unknown, ready: boolean) {
  if (ready && frames.has(id)) {
    postToFrames(id, message);
    return;
  }
  pending.set(id, [...(pending.get(id) ?? []), message]);
}

export function flushPending(id: string) {
  const list = pending.get(id);
  if (!list) return;
  pending.delete(id);
  for (const message of list) postToFrames(id, message);
}
