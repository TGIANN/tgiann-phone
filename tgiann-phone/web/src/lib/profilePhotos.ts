import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { setProfilePhotos } from "@/store/contactsSlice";
import { MOCK_PROFILE_PHOTOS } from "@/dev/mockNui";

const BATCH_DELAY = 60;
const BATCH_MAX = 50;

const requested = new Set<string>();
let queue: string[] = [];
let timer: number | null = null;

async function flush() {
  timer = null;
  const keys = queue.slice(0, BATCH_MAX);
  queue = queue.slice(BATCH_MAX);
  if (queue.length > 0) timer = window.setTimeout(flush, BATCH_DELAY);
  if (keys.length === 0) return;

  const mock = Object.fromEntries(keys.map((key) => [key, MOCK_PROFILE_PHOTOS[key] ?? ""]));
  const res = await fetchNui<{ ok?: boolean; photos?: Record<string, string> }>("profilePhotos", { keys }, { mockData: { ok: true, photos: mock }, mockDelay: 120 }).catch(() => null);
  const photos = res?.ok && res.photos && !Array.isArray(res.photos) ? res.photos : {};
  store.dispatch(setProfilePhotos(Object.fromEntries(keys.map((key) => [key, photos[key] ?? ""]))));
}

/** Asks the server once per session for the shared photo of a number or email (batched). */
export function requestProfilePhoto(key: string) {
  if (!key || requested.has(key)) return;
  requested.add(key);
  queue.push(key);
  if (timer === null) timer = window.setTimeout(flush, BATCH_DELAY);
}
