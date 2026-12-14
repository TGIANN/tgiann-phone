import { fetchNui } from "@/lib/nui";
import { base64ToBytes } from "@/lib/videoMerge";

/* Recordings kept on the game server can not be fetched over HTTP from the
   NUI (https page, http game port: mixed content). They travel the game
   network instead: NUI asks Lua, the server has tgiann-voice-lib stream the
   file to this client as base64 over a latent event, Lua chunks it into the
   NUI. One transfer at a time, in request order. */

export const SERVER_VOICE_PATH = "/tgiann-voice-lib/recordings/";

const TRANSFER_TIMEOUT_MS = 90_000;

interface Transfer {
  id: number;
  parts: string[];
  expected: number;
  resolve: (bytes: Uint8Array) => void;
  reject: (err: Error) => void;
  timer: number;
}

let nextId = 1;
let current: Transfer | null = null;
let queue: Promise<unknown> = Promise.resolve();

/** True for files stored with the lib's "server" storage type (any host, or relative). */
export function isServerVoiceUrl(url: string) {
  return url.includes(SERVER_VOICE_PATH);
}

function finish(transfer: Transfer) {
  window.clearTimeout(transfer.timer);
  if (current === transfer) current = null;
}

/** Called for every chunk relayed by Lua (`voiceFileChunk`). */
export function onVoiceFileChunk(chunk: { id: number; index: number; total: number; data: string }) {
  const transfer = current;
  if (!transfer || transfer.id !== chunk.id) return;
  transfer.expected = chunk.total;
  transfer.parts[chunk.index - 1] = chunk.data;
  if (transfer.parts.filter((p) => p !== undefined).length < transfer.expected) return;
  const bytes = base64ToBytes(transfer.parts.join(""));
  finish(transfer);
  if (bytes && bytes.length >= 8) transfer.resolve(bytes);
  else transfer.reject(new Error("recording is missing on the server"));
}

function requestTransfer(url: string): Promise<Uint8Array> {
  return new Promise<Uint8Array>((resolve, reject) => {
    const id = nextId++;
    const transfer: Transfer = {
      id,
      parts: [],
      expected: 0,
      resolve,
      reject,
      timer: window.setTimeout(() => {
        finish(transfer);
        reject(new Error("transfer timed out"));
      }, TRANSFER_TIMEOUT_MS),
    };
    current = transfer;
    fetchNui<boolean>("voiceFetch", { id, url }, { mockData: false, mockDelay: 100 })
      .then((ok) => {
        if (ok === true) return;
        finish(transfer);
        reject(new Error("server refused the transfer"));
      })
      .catch((err) => {
        finish(transfer);
        reject(err instanceof Error ? err : new Error(String(err)));
      });
  });
}

/** Fetches a server-stored recording through the game network. */
export function fetchServerVoice(url: string): Promise<Uint8Array> {
  const run = queue.then(() => requestTransfer(url));
  queue = run.catch(() => {});
  return run;
}
