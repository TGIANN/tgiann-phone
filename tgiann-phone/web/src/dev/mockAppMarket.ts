import type { AppReview, AppMarketStats } from "@/types/apps";
import { demoAppInstalls, demoCustomApps } from "@/demo/demoCustomApps";
import { mockPhoto } from "@/dev/mockMedia";

/** Browser-mode App Market server: install choices, purchases and reviews kept in memory. */
const DEV = __PHONE_MOCK__;

const NOW = Date.now();
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

const stats: Record<string, AppMarketStats> = {
  kiwitter: { downloads: 4200, rating: 4.2, ratingCount: 530 },
  bank: { downloads: 3900, rating: 4.7, ratingCount: 402 },
  mail: { downloads: 2100, rating: 3.9, ratingCount: 120 },
  calendar: { downloads: 1800, rating: 4.1, ratingCount: 96 },
  notes: { downloads: 1600, rating: 4.4, ratingCount: 88 },
  billing: { downloads: 1200, rating: 3.6, ratingCount: 61 },
  calculator: { downloads: 900, rating: 4.8, ratingCount: 40 },
  voice: { downloads: 700, rating: 4, ratingCount: 22 },
  gallery: { downloads: 3000, rating: 4.3, ratingCount: 210 },
  camera: { downloads: 3100, rating: 4.6, ratingCount: 260 },
  racer: { downloads: 640, rating: 4.4, ratingCount: 58 },
  pizzahub: { downloads: 120, rating: 3.8, ratingCount: 9 },
};
// Website demo: the tgiann-phone-apps apps get believable store numbers
if (import.meta.env.MODE === "demo")
  demoCustomApps().forEach((app, i) => {
    stats[app.id] = { downloads: 900 + ((i * 1373) % 6200), rating: 4 + ((i * 7) % 10) / 10, ratingCount: 40 + ((i * 97) % 700) };
  });

const installed: Record<string, boolean> = import.meta.env.MODE === "demo" ? demoAppInstalls() : {};
const purchased = new Set<string>();
const myReviews: Record<string, { stars: number; text?: string }> = { kiwitter: { stars: 5, text: "Best way to keep up with the city" } };

const svg = (body: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${body}</svg>`)}`;
const RACER_ICON = svg('<rect width="120" height="120" fill="#111827"/><path d="M18 78 L42 46 H86 L102 78 Z" fill="#f43f5e"/><circle cx="40" cy="82" r="11" fill="#f9fafb"/><circle cx="84" cy="82" r="11" fill="#f9fafb"/>');
const PIZZA_ICON = svg('<rect width="120" height="120" fill="#f97316"/><path d="M60 24 L98 92 H22 Z" fill="#fde68a"/><circle cx="58" cy="62" r="7" fill="#dc2626"/><circle cx="70" cy="80" r="6" fill="#dc2626"/><circle cx="48" cy="82" r="6" fill="#dc2626"/>');

const NAMES = ["Rico Vance", "Mila Ortega", "Dex Holloway", "Ivy Carrow", "June Pratt", "Theo Marsh", "Nia Brooks", "Cole Denton"];
const TEXTS = ["Works great, use it every day.", "Clean and fast. Would love a widget.", undefined, "Crashed once but the update fixed it.", "Best app on this phone, no contest.", undefined, "Does what it says.", "Needs a dark mode toggle inside the app."];

const seedReviews = (id: string): AppReview[] =>
  Array.from({ length: 26 }, (_, i) => ({
    name: NAMES[i % NAMES.length],
    stars: 5 - (i % 4 === 3 ? 3 : i % 3),
    text: TEXTS[i % TEXTS.length],
    time: NOW - i * 7 * 3600 * 1000 - id.length * MIN,
    mine: false,
  }));

const reviewCache: Record<string, AppReview[]> = {};

export function mockStoreBoot() {
  if (!DEV) return undefined;
  return { stats: { ...stats }, installed: { ...installed }, purchased: [...purchased], myReviews: { ...myReviews }, config: { reviewMaxLength: 200, reviewsEnabled: true } };
}

export function mockStoreInstall(id: string, price: number) {
  if (!DEV) return undefined;
  if (id === "pizzahub") return { ok: false, error: "UI_APPMARKET_ERR_NO_MONEY", installedState: { ...installed } };
  const charged = price > 0 && !purchased.has(id) ? price : undefined;
  if (charged) purchased.add(id);
  if (!(id in installed)) stats[id] = { ...(stats[id] ?? { rating: 0, ratingCount: 0, downloads: 0 }), downloads: (stats[id]?.downloads ?? 0) + 1 };
  installed[id] = true;
  return { ok: true, installedState: { ...installed }, charged };
}

export function mockStoreUninstall(id: string) {
  if (!DEV) return undefined;
  installed[id] = false;
  return { ok: true, installedState: { ...installed } };
}

export function mockStoreReviews(id: string, offset: number) {
  if (!DEV) return undefined;
  reviewCache[id] ??= seedReviews(id);
  const mine = myReviews[id];
  const list = mine ? [{ name: "Me", stars: mine.stars, text: mine.text, time: NOW, mine: true }, ...reviewCache[id]] : reviewCache[id];
  return { reviews: list.slice(offset, offset + 20), hasMore: offset + 20 < list.length };
}

export function mockStoreRate(id: string, stars: number, text?: string) {
  if (!DEV) return undefined;
  const had = !!myReviews[id];
  myReviews[id] = { stars, text };
  const s = stats[id] ?? { downloads: 0, rating: 0, ratingCount: 0 };
  const count = had ? s.ratingCount : s.ratingCount + 1;
  const rating = Math.round(((s.rating * s.ratingCount + stars) / Math.max(1, s.ratingCount + (had ? 0 : 1))) * 10) / 10;
  stats[id] = { ...s, rating, ratingCount: count };
  return { ok: true, rating, ratingCount: count };
}

/** Custom apps a dev session registers (a paid game with screenshots, a free one that fails to install). */
export const MOCK_CUSTOM_STORE_APPS = DEV && import.meta.env.MODE !== "demo"
  ? [
      {
        id: "racer",
        label: "Street Racer",
        source: "custom" as const,
        description: "Arcade street races across the city. Beat your friends' lap times.",
        developer: "Night Owl Games",
        category: "games",
        ageRating: 12,
        size: 84000,
        images: [mockPhoto("racer1"), mockPhoto("racer2")],
        price: 2500,
        iconUrl: RACER_ICON,
        game: true,
        removable: true,
        enabled: true,
        defaultInstalled: false,
        addedAt: NOW - 2 * DAY,
      },
      {
        id: "pizzahub",
        label: "Pizza Hub",
        source: "custom" as const,
        description: "Order a pie to your door in minutes.",
        developer: "Slice Co",
        category: "lifestyle",
        size: 12000,
        price: 900,
        iconUrl: PIZZA_ICON,
        removable: true,
        enabled: true,
        defaultInstalled: false,
        addedAt: NOW - 30 * MIN,
      },
    ]
  : [];
