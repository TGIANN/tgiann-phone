import { useSyncExternalStore } from "react";

/** What tgiann-core's admin panel posts to an embed frame (EmbedW.tsx) on load and on every change. */
export interface EmbedData {
  value: unknown;
  row: Record<string, unknown> | null;
  key?: string;
  /** records of the files the schema's embed lists: file -> key -> record */
  records: Record<string, Record<string, Record<string, unknown>>>;
}

export interface ActionResult<T = unknown> {
  ok: boolean;
  value?: T;
  msgKey?: string;
}

let data: EmbedData | null = null;
const listeners = new Set<() => void>();
const pending = new Map<number, (result: ActionResult) => void>();
let nextId = 1;

function onMessage(event: MessageEvent) {
  if (event.source !== window.parent) return;
  const msg = event.data as { type?: string; id?: number; result?: ActionResult } & Partial<EmbedData>;
  if (msg?.type === "tgiAdminEmbed") {
    data = { value: msg.value, row: msg.row ?? null, key: msg.key, records: msg.records ?? {} };
    listeners.forEach((fn) => fn());
  } else if (msg?.type === "tgiAdminEmbedActionResult" && typeof msg.id === "number") {
    pending.get(msg.id)?.(msg.result ?? { ok: false });
    pending.delete(msg.id);
  }
}

/** Starts listening to the panel; `early` are the messages main.tsx kept while this chunk loaded. */
export function startBridge(early: MessageEvent[]) {
  early.forEach(onMessage);
  window.addEventListener("message", onMessage);
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** The panel's last data message (null until the first one arrives). */
export function useEmbedData(): EmbedData | null {
  return useSyncExternalStore(subscribe, () => data);
}

let queue: Promise<unknown> = Promise.resolve();
const ACTION_TIMEOUT_MS = 20000;

/** Runs the script's AdminPanel.OnAction(name) through the panel. Queued: core refuses an action while another runs
 *  (a save on blur followed by a button click, a status right after a write). */
export function embedAction<T = unknown>(action: string, values: Record<string, unknown>): Promise<ActionResult<T>> {
  const send = () =>
    new Promise<ActionResult<T>>((resolve) => {
      const id = nextId++;
      // the panel answers nothing when its own call fails: give up so the queue goes on
      const timer = window.setTimeout(() => pending.get(id)?.({ ok: false }), ACTION_TIMEOUT_MS);
      pending.set(id, (result) => {
        window.clearTimeout(timer);
        pending.delete(id);
        resolve(result as ActionResult<T>);
      });
      window.parent.postMessage({ type: "tgiAdminEmbedAction", id, action, values }, "*");
    });
  const next = queue.then(send);
  queue = next;
  return next;
}
