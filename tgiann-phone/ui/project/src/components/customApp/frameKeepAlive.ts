/* Custom app pages that must survive the phone being put away (a live stream they host or watch): the park
   (usePhonePark) skips rebuilding the screen while any is set, so their iframes stay, and CustomAppFrames keeps
   them past its recent-apps cap. */

let keepAlive: readonly string[] = [];
const listeners = new Set<() => void>();

export function setFrameKeepAlive(appId: string, on: boolean) {
  if (on === keepAlive.includes(appId)) return;
  keepAlive = on ? [...keepAlive, appId] : keepAlive.filter((id) => id !== appId);
  listeners.forEach((fn) => fn());
}

export function anyFrameKeepAlive(): boolean {
  return keepAlive.length > 0;
}

export function subscribeFrameKeepAlive(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export const getFrameKeepAlive = () => keepAlive;
