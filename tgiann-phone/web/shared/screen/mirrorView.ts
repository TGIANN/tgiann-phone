import { EventType, Replayer, type eventWithTime } from "rrweb";
import "rrweb/dist/style.css";
import { RECT_TAG, type PhoneRect } from "./mirror";

/* Show phone nearby, watching side: batches come back as text and are replayed live into a sandboxed copy of the
 * owner's page. */

async function streamText(stream: ReadableStream<Uint8Array>) {
  return new Response(stream).text();
}

export async function unpackEvents(data: string, packed: boolean): Promise<eventWithTime[]> {
  if (!packed) return JSON.parse(data) as eventWithTime[];
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const text = await streamText(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")));
  return JSON.parse(text) as eventWithTime[];
}

/** Delay the replay keeps so batches that arrive a bit late still land in order. */
const LIVE_DELAY_MS = 250;

export interface MirrorView {
  push: (events: eventWithTime[]) => void;
  destroy: () => void;
}

/** Rebuilds a recorded page inside `root`; `onRect` follows where the phone screen is on it. */
export function createMirrorView(root: HTMLElement, onRect: (rect: PhoneRect) => void): MirrorView {
  const replayer = new Replayer([], {
    root,
    liveMode: true,
    mouseTail: false,
    showWarning: false,
    triggerFocus: false,
    UNSAFE_replayCanvas: false,
    insertStyleRules: ["html, body { overflow: hidden !important; cursor: default !important; }"],
  });
  replayer.startLive(Date.now() - LIVE_DELAY_MS);
  let ready = false;
  return {
    push: (events) => {
      const now = Date.now();
      for (const event of events) {
        if (event.type === EventType.Custom && event.data.tag === RECT_TAG) onRect(event.data.payload as PhoneRect);
        if (event.type === EventType.Meta || event.type === EventType.FullSnapshot) ready = true;
        if (!ready) continue;
        replayer.addEvent({ ...event, timestamp: now } as eventWithTime);
      }
    },
    destroy: () => replayer.destroy(),
  };
}
