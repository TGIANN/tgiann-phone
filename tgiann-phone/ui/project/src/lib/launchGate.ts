/* Counts app windows whose open zoom is still running. Answers that would fill an app with data
   wait for it to settle: a large first render in the middle of the zoom drops its frames. */

/** A zoom that never reports its end (interrupted, motion off) stops holding answers after this. */
const MAX_HOLD_MS = 900;

let running = 0;
let waiters: (() => void)[] = [];

function flush() {
  const list = waiters;
  waiters = [];
  list.forEach((resolve) => resolve());
}

/** Marks an app window as zooming open; the returned function (safe to call twice) marks it settled. */
export function beginLaunch(): () => void {
  running += 1;
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    window.clearTimeout(timer);
    running -= 1;
    if (running === 0) flush();
  };
  const timer = window.setTimeout(end, MAX_HOLD_MS);
  return end;
}

/** Resolves right away when no app is opening, else once every opening window settled. */
export function whenLaunchIdle(): Promise<void> {
  return running === 0 ? Promise.resolve() : new Promise((resolve) => waiters.push(resolve));
}
