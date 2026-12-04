import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { addWatched, removeWatched, setTgiPanelOpen, setSharing } from "@/store/screenShareSlice";
import { packEvents, startMirror, type eventWithTime, type MirrorRecorder, type PhoneRect } from "@lib-shared/screen/mirror";
import { unpackEvents } from "@lib-shared/screen/mirrorView";

/* Show phone nearby. Our side: while at least one player stands close, this page records its screen changes and
   sends them in numbered batches. Their side: batches are put back in order and handed to the mirror view.
   A batch holding a full snapshot is big, so it travels as a slow latent event and the small batches after it
   overtake it: a viewer waits for a full batch and starts its order there. */

/** Batches held back waiting for a missing one before it is given up on. */
const REORDER_MAX = 20;
const QUEUE_MAX = 300;
/** Batches kept while a new viewer waits for its first full snapshot. */
const WAITING_MAX = 400;
/** rrweb EventType.FullSnapshot */
const FULL_SNAPSHOT = 2;
/** A viewer still without a picture after this long gets its state logged. */
const STUCK_MS = 8000;

/** config.debug: one line per step in the F8 console. */
function log(...parts: unknown[]) {
  if (!store.getState().phone.showPhoneNearby.debug) return;
  const line = parts.map((p) => (typeof p === "string" ? p : JSON.stringify(p))).join(" ");
  console.log(`[screenShare] ${line}`);
  void fetchNui("screenShareLog", { line }).catch(() => {});
}

const kb = (text: string) => `${Math.round(text.length / 102.4) / 10}KB`;

let recorder: MirrorRecorder | null = null;
let viewers = new Set<number>();
let seq = 0;
let sending: Promise<void> = Promise.resolve();

function phoneRect(): PhoneRect | null {
  const el = document.querySelector(".phone-screen");
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
}

function send(events: eventWithTime[]) {
  const n = ++seq;
  const full = events.some((e) => e.type === FULL_SNAPSHOT);
  sending = sending.then(async () => {
    const { data, packed } = await packEvents(events);
    if (full || data.length > 65536) log("send", { seq: n, full, size: kb(data), packed, events: events.length });
    await fetchNui("screenEvents", { seq: n, data, packed, full }).catch((err) => log("send failed", { seq: n, error: String(err) }));
  });
}

function stopRecording() {
  recorder?.stop();
  recorder = null;
}

/** Turns Show phone nearby on; false when the server refused. */
export async function startShare(): Promise<boolean> {
  if (store.getState().screenShare.sharing || !store.getState().phone.showPhoneNearby.active) return false;
  const res = await fetchNui<{ ok: boolean }>("screenShare", { on: true }, { mockData: { ok: true } });
  log("start", { ok: res?.ok === true });
  if (!res?.ok) return false;
  store.dispatch(setSharing({ on: true, viewers: [] }));
  return true;
}

export function stopShare(tellServer = true) {
  log("stop", { tellServer });
  stopRecording();
  viewers = new Set();
  store.dispatch(setSharing({ on: false, viewers: [] }));
  if (tellServer) fetchNui("screenShare", { on: false }).catch(() => {});
}

/** Server: who watches us now (or the share ended). New viewers get a fresh full picture. */
export function onShareState(data: { on: boolean; viewers?: number[] }) {
  if (!data.on) {
    if (store.getState().screenShare.sharing) stopShare(false);
    return;
  }
  const next = new Set(data.viewers ?? []);
  const joined = [...next].some((id) => !viewers.has(id));
  viewers = next;
  store.dispatch(setSharing({ on: true, viewers: [...next] }));
  log("viewers", { viewers: [...next], joined, recording: recorder !== null });
  if (next.size === 0) return stopRecording();
  if (!recorder) {
    recorder = startMirror(send, phoneRect);
    log("recording", { rect: phoneRect() });
  } else if (joined) recorder.snapshot();
}

interface Batch {
  data: string;
  packed: boolean;
}

interface View {
  /** A full snapshot came in: batches are in order from it on. */
  ready: boolean;
  expected: number;
  pending: Map<number, Batch>;
  chain: Promise<void>;
  listener: ((events: eventWithTime[]) => void) | null;
  queue: eventWithTime[][];
}

const views = new Map<number, View>();

/** Server: a phone near us started (or stopped) being shown to us. */
export function onShareView(data: { owner: number; on: boolean; name?: string; frame?: string }) {
  log("view", data);
  if (!data.on) {
    views.delete(data.owner);
    store.dispatch(removeWatched(data.owner));
    return;
  }
  if (views.has(data.owner)) return;
  const view: View = { ready: false, expected: 0, pending: new Map(), chain: Promise.resolve(), listener: null, queue: [] };
  views.set(data.owner, view);
  store.dispatch(addWatched({ owner: data.owner, name: data.name ?? "", frame: data.frame ?? "" }));
  window.setTimeout(() => {
    if (views.get(data.owner) === view && !view.ready)
      log("still connecting", { owner: data.owner, waiting: view.pending.size, seqs: [...view.pending.keys()].slice(0, 10), mirrored: view.listener !== null });
  }, STUCK_MS);
}

function deliver(view: View, events: eventWithTime[]) {
  if (view.listener) view.listener(events);
  else if (view.queue.length < QUEUE_MAX) view.queue.push(events);
}

/** Takes every batch that is next in line, gives up on a gap that stays open too long. */
function drain(view: View) {
  if (view.pending.size > REORDER_MAX && !view.pending.has(view.expected)) {
    log("gap skipped", { from: view.expected, to: Math.min(...view.pending.keys()) });
    view.expected = Math.min(...view.pending.keys());
  }
  let batch = view.pending.get(view.expected);
  while (batch) {
    const current = batch;
    view.pending.delete(view.expected);
    view.expected++;
    const n = view.expected - 1;
    view.chain = view.chain.then(async () => {
      const events = await unpackEvents(current.data, current.packed).catch((err) => {
        log("unpack failed", { seq: n, error: String(err) });
        return null;
      });
      if (events) deliver(view, events);
    });
    batch = view.pending.get(view.expected);
  }
}

export function onScreenEvents(data: { owner: number; seq: number; data: string; packed?: boolean; full?: boolean }) {
  const view = views.get(data.owner);
  if (!view || typeof data.data !== "string") return log("batch without a view", { owner: data.owner, seq: data.seq });
  if (!view.ready) {
    if (!data.full) {
      if (view.pending.size < WAITING_MAX) view.pending.set(data.seq, { data: data.data, packed: data.packed === true });
      return;
    }
    // The picture starts here: the changes recorded before it are already in it
    view.ready = true;
    view.expected = data.seq;
    for (const key of view.pending.keys()) if (key < data.seq) view.pending.delete(key);
    log("full snapshot", { owner: data.owner, seq: data.seq, size: kb(data.data), queued: view.pending.size });
  }
  if (data.seq < view.expected) return;
  view.pending.set(data.seq, { data: data.data, packed: data.packed === true });
  drain(view);
}

/** The mirror view of a watched phone takes its batches (queued ones first). */
/** The mirror view built the owner's screen (its phone rect is known). */
export function logViewReady(owner: number) {
  log("screen shown", { owner });
}

export function subscribeView(owner: number, listener: (events: eventWithTime[]) => void) {
  const view = views.get(owner);
  if (!view) return () => {};
  view.listener = listener;
  for (const events of view.queue.splice(0)) listener(events);
  return () => {
    if (view.listener === listener) view.listener = null;
  };
}

// Putting the phone away ends the share and closes TGI Panel
let wasOpen = store.getState().phone.open;
store.subscribe(() => {
  const open = store.getState().phone.open;
  if (wasOpen && !open) {
    if (store.getState().screenShare.sharing) stopShare();
    if (store.getState().screenShare.tgiPanelOpen) store.dispatch(setTgiPanelOpen(false));
  }
  wasOpen = open;
});
