import type { PhoneAppEntry } from "@/types/apps";
import { ACCESSORIES_APPS, PHONE_APPS } from "@/demo/demoPackages";

/* Website demo: tgiann-phone-apps registered on the phone the way its client does in game (BuildAppEntry /
   BuildArcadeGameEntries + AddPhoneApp), with its demo build under apps/ next to the phone page. Casely of
   tgiann-phone-accessories is built into the same pages. */

const RESOURCE = "tgiann-phone-apps";
const page = (id: string) => `apps/index.html?host=tgiann&app=${id}`;

/** PhoneAppsMeta of tgiann-phone-apps/shared/apps.lua. */
const META: Record<string, { category: string; ageRating: number; size: number; colors: string[]; accent: string; game?: boolean }> = {
  whatsup: { category: "communication", ageRating: 4, size: 48200, colors: ["#60d669", "#1faf38"], accent: "#30d158" },
  instaframe: { category: "social", ageRating: 12, size: 61700, colors: ["#3fb47a", "#22806e", "#5a3fa0"], accent: "#3fb47a" },
  tiktak: { category: "entertainment", ageRating: 12, size: 72300, colors: ["#2a2c30", "#111214"], accent: "#ff2d6f" },
  snapmessage: { category: "social", ageRating: 12, size: 43900, colors: ["#ffc83d", "#ffc83d"], accent: "#ffc83d" },
  flare: { category: "lifestyle", ageRating: 18, size: 39800, colors: ["#ff7a59", "#fd297b"], accent: "#ff5a6e" },
  shade: { category: "communication", ageRating: 18, size: 21400, colors: ["#2a2f38", "#111317"], accent: "#3d86ff" },
  askme: { category: "social", ageRating: 12, size: 24600, colors: ["#3d8bff", "#1060f0"], accent: "#4a93ff" },
  onlyfancy: { category: "entertainment", ageRating: 18, size: 35200, colors: ["#1aa3ff", "#0a66e8"], accent: "#2aa8ff" },
  bazaar: { category: "shopping", ageRating: 4, size: 31800, colors: ["#ffd400", "#ffa600"], accent: "#ffd400" },
  cityhub: { category: "food", ageRating: 4, size: 52900, colors: ["#ff3b4e", "#ff7a3d"], accent: "#ff5a4a" },
  moonshot: { category: "finance", ageRating: 17, size: 44100, colors: ["#7066e0", "#4a43b8"], accent: "#7066e0" },
  arcade: { category: "games", ageRating: 4, size: 27500, colors: ["#ff9f1c", "#ff4f6d"], accent: "#ff8a3d", game: true },
  dostream: { category: "entertainment", ageRating: 12, size: 46300, colors: ["#a970ff", "#6b2ee6"], accent: "#a970ff" },
  weazel: { category: "news", ageRating: 12, size: 29800, colors: ["#e8312f", "#a3151a"], accent: "#e8312f" },
  petto: { category: "games", ageRating: 4, size: 33600, colors: ["#ffc59e", "#ff8fab"], accent: "#ff8a5c", game: true },
};

/** client/app/hosts.lua of tgiann-phone-accessories (tgiann adapter). */
const ACCESSORIES_META = { resourceName: "tgiann-phone-accessories", category: "lifestyle", ageRating: 4, size: 18400, colors: ["#ff5a7a", "#e8336b"], accent: "#e8336b" };

/** ArcadeGameColors + UI_ARCADE_GAME_* of tgiann-phone-apps. */
const ARCADE_GAMES: { id: string; name: string; hint: string; colors: string[] }[] = [
  { id: "serpent", name: "Serpent", hint: "Eat, grow, don't bite yourself", colors: ["#2fa866", "#2fa866"] },
  { id: "merge", name: "Merge", hint: "Slide tiles, join equal numbers", colors: ["#1fa0b4", "#1fa0b4"] },
  { id: "mines", name: "Mines", hint: "Clear the field without a boom", colors: ["#e5484d", "#e5484d"] },
  { id: "stack", name: "Stack", hint: "Drop blocks, build it high", colors: ["#8b6fe0", "#8b6fe0"] },
  { id: "hop", name: "Hop", hint: "Fly between the cacti", colors: ["#f2995f", "#f2995f"] },
  { id: "tictac", name: "Tic Tac", hint: "Three in a row", colors: ["#4a6cf0", "#4a6cf0"] },
  { id: "four", name: "Drop Four", hint: "Four in a row", colors: ["#ff5a7a", "#ff5a7a"] },
];

const base = (id: string, addedAt: number): Pick<PhoneAppEntry, "source" | "enabled" | "removable" | "defaultInstalled" | "developer" | "resourceName" | "price" | "fixBlur" | "addedAt" | "iconUrl" | "glyphUrl"> => ({
  source: "custom",
  enabled: true,
  removable: true,
  defaultInstalled: false,
  developer: "TGIANN",
  resourceName: RESOURCE,
  price: 0,
  fixBlur: true,
  addedAt,
  iconUrl: `apps/icons/${id}.svg`,
  glyphUrl: `apps/icons/glyphs/${id}.svg`,
});


/** Built on call: the dev mocks import this module, the game build must not run it. */
export const demoCustomApps = (): PhoneAppEntry[] => [
  ...PHONE_APPS.map((app, i): PhoneAppEntry => {
    const meta = META[app.id];
    return {
      ...base(app.id, Date.now() - 60_000 + i),
      id: app.id,
      label: app.name,
      description: app.desc,
      category: meta.category,
      ageRating: meta.ageRating,
      size: meta.size,
      game: meta.game === true,
      iconColors: { background: meta.colors, accent: meta.accent },
      ui: page(app.id),
    };
  }),
  ...ARCADE_GAMES.map((game, i): PhoneAppEntry => ({
    ...base(`arcade_${game.id}`, Date.now() - 59_900 + i),
    id: `arcade_${game.id}`,
    label: game.name,
    description: game.hint,
    category: "games",
    ageRating: 4,
    size: 1800,
    game: true,
    parent: "arcade",
    iconColors: { background: game.colors, accent: game.colors[0] },
    ui: page("arcade"),
  })),
  ...ACCESSORIES_APPS.map((app, i): PhoneAppEntry => ({
    ...base(app.id, Date.now() - 59_800 + i),
    resourceName: ACCESSORIES_META.resourceName,
    glyphUrl: undefined,
    id: app.id,
    label: app.name,
    description: app.desc,
    category: ACCESSORIES_META.category,
    ageRating: ACCESSORIES_META.ageRating,
    size: ACCESSORIES_META.size,
    game: false,
    iconColors: { background: ACCESSORIES_META.colors, accent: ACCESSORIES_META.accent },
    ui: page(app.id),
  })),
];

/** Everything starts installed: the visitor sees all apps on the home screen and can still remove them in the App Market. */
export const demoAppInstalls = (): Record<string, boolean> => Object.fromEntries(demoCustomApps().map((app) => [app.id, true]));
