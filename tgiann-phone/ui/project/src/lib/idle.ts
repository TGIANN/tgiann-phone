/** Runs `fn` in an idle slot after the next paint; returns a cancel function. */
export function whenIdle(fn: () => void, timeout = 1000): () => void {
  let idle = 0;
  let timer = 0;
  const frame = requestAnimationFrame(() => {
    if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(fn, { timeout });
    else timer = window.setTimeout(fn, 50);
  });
  return () => {
    cancelAnimationFrame(frame);
    if (idle) window.cancelIdleCallback(idle);
    if (timer) window.clearTimeout(timer);
  };
}
