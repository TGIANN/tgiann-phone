/* Website demo: which product page this is and which apps each package brings. One build serves both pages
   (demo.tgiann.com/phone/ and /phone-apps/); the page is told apart by its path. */

export type DemoProduct = "phone" | "phone-apps";

/** Packages shown in the side panel: the two pages plus add-ons that only bring apps (no page of their own here). */
export type DemoSection = DemoProduct | "phone-accessories";

export const DEMO_PRODUCT: DemoProduct = window.location.pathname.includes("/phone-apps") ? "phone-apps" : "phone";

export interface PackageInfo {
  title: string;
  /** One line under the title. */
  pitch: string;
  /** Tebex package id (tgiann.com/package/<id> redirects to the package page). */
  packageId: string;
}

export const PACKAGES: Record<DemoSection, PackageInfo> = {
  phone: { title: "TGIANN Phone", pitch: "The phone itself with its built-in apps.", packageId: "7698296" },
  "phone-apps": { title: "TGIANN Phone Apps", pitch: "15 extra apps. Works with TGIANN Phone, LB Phone, 17mov Phone and Codem Phone.", packageId: "5314417" },
  "phone-accessories": { title: "TGIANN Phone Accessories", pitch: "Cases, charms and letters for phones in a 3D studio, plus Casely to share and sell the designs.", packageId: "7728367" },
};

export const packageUrl = (product: DemoSection) => `https://tgiann.com/package/${PACKAGES[product].packageId}`;

export interface PhoneAppsApp {
  id: string;
  name: string;
  desc: string;
}

/** The apps tgiann-phone-apps adds (APP_*_NAME / APP_*_DESC of its languages/en.lua), in its PhoneAppsOrder. */
export const PHONE_APPS: PhoneAppsApp[] = [
  { id: "whatsup", name: "Whats Up", desc: "Chats, groups, communities, status updates and voice calls with your phone number." },
  { id: "instaframe", name: "Insta Frame", desc: "Share photos, stories and reels with your followers." },
  { id: "tiktak", name: "Tiktak", desc: "Short videos, trends and a feed made for you." },
  { id: "snapmessage", name: "Snap Message", desc: "Snaps that disappear, streaks with friends and quick stories." },
  { id: "flare", name: "Flare", desc: "Swipe, match and meet new people in the city." },
  { id: "shade", name: "Shade", desc: "Anonymous rooms where nobody knows your name." },
  { id: "askme", name: "Ask.me", desc: "Ask anything, answer anonymously." },
  { id: "onlyfancy", name: "Only Fancy", desc: "Support your favourite creators and unlock their posts." },
  { id: "bazaar", name: "Bazaar", desc: "Buy, sell, rent and hire with ads from the whole city." },
  { id: "cityhub", name: "City Hub", desc: "Find city businesses, read reviews and order for pickup or delivery." },
  { id: "moonshot", name: "Moonshot", desc: "Launch and trade player made coins. To the moon or to zero." },
  { id: "arcade", name: "Arcade", desc: "Quick games to play alone or against friends." },
  { id: "dostream", name: "DoStream", desc: "Go live from your phone, watch the city's streamers, chat, donate and subscribe." },
  { id: "weazel", name: "Weazel News", desc: "The city's news: breaking stories, live reports and comments." },
  { id: "petto", name: "Petto", desc: "Adopt a tiny pet, feed it, wash it, play with it and watch it grow." },
];

/** Icon of a tgiann-phone-apps app inside the demo (its build sits under apps/). */
export const phoneAppsIcon = (id: string) => `apps/icons/${id}.svg`;

/** The app tgiann-phone-accessories adds (APP_CASELY_* of its languages/en.lua). */
export const ACCESSORIES_APPS: PhoneAppsApp[] = [{ id: "casely", name: "Casely", desc: "Share and sell your phone designs" }];

/** The 3D studio of tgiann-phone-accessories is its own demo page (demo.tgiann.com/phone-accessories/). */
export const ACCESSORIES_STUDIO_URL = "../phone-accessories/";
