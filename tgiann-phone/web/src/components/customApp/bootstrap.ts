import type { PhoneAppEntry } from "@/types/apps";
import type { LbSettings } from "@/components/customApp/lbSettings";

/** LB's app box is about 28.13rem wide: fixBlur apps get html font-size = iframe width / this. */
export const FIXBLUR_REM_WIDTH = 28.13;

export interface HostGlobals {
  components: unknown;
  settings: LbSettings;
  setApp: (app: unknown) => void;
  formatPhoneNumber: (number: string) => string;
  getWindowSize: () => CustomAppWindowSize;
}

/** What a custom app can read about its window: size in phone units (a folded phone is 390x844). */
export interface CustomAppWindowSize {
  width: number;
  height: number;
  large: boolean;
  unfolded: boolean;
  split: boolean;
}

type HostWindow = Window & {
  __tgiannCustomApps?: Record<string, HostGlobals>;
} & Partial<HostGlobals>;

const BRIDGE_URL = new URL("customapp-bridge.js", document.baseURI).href;

/** fixBlur font size in px for an iframe `width` px wide; null for bitmap-scaled apps. */
export const fixBlurFontPx = (entry: PhoneAppEntry, width: number) =>
  entry.fixBlur === true && entry.game !== true && width > 0
    ? width / FIXBLUR_REM_WIDTH
    : null;

/** Styles and attributes LB sets on the app document (templates ship body { visibility: hidden }). */
export function applyDocument(
  frame: HTMLIFrameElement,
  theme: string,
  fontPx: number | null,
) {
  const doc = frame.contentDocument;
  if (!doc?.documentElement || !doc.body) return;
  const html = doc.documentElement.style;
  html.height = "100%";
  html.width = "100%";
  html.padding = "0";
  html.margin = "0";
  html.visibility = "visible";
  if (fontPx !== null) html.fontSize = `${fontPx}px`;
  const body = doc.body.style;
  body.visibility = "visible";
  body.height = "100%";
  body.width = "100%";
  body.padding = "0";
  body.margin = "0";
  doc.body.setAttribute("data-theme", theme);
  doc.body.setAttribute("data-device", "phone");
}

export function setDocumentTheme(frame: HTMLIFrameElement, theme: string) {
  frame.contentDocument?.body?.setAttribute("data-theme", theme);
}

export function setDocumentSize(frame: HTMLIFrameElement, large: boolean) {
  frame.contentDocument?.body?.setAttribute("data-phone-size", large ? "large" : "small");
}

export function setDocumentFont(frame: HTMLIFrameElement, fontPx: number) {
  const html = frame.contentDocument?.documentElement;
  if (html) html.style.fontSize = `${fontPx}px`;
}

export function publishGlobals(appId: string, globals: HostGlobals) {
  const host = window as HostWindow;
  host.__tgiannCustomApps = { ...host.__tgiannCustomApps, [appId]: globals };
  host.components = globals.components;
  host.settings = globals.settings;
  host.setApp = globals.setApp;
  host.formatPhoneNumber = globals.formatPhoneNumber;
}

export function dropGlobals(appId: string) {
  const host = window as HostWindow;
  if (host.__tgiannCustomApps) delete host.__tgiannCustomApps[appId];
}

/** Globals script (JSON-encoded values, objects copied from the phone window) followed by the bridge script. */
export function injectScripts(frame: HTMLIFrameElement, entry: PhoneAppEntry) {
  const doc = frame.contentDocument;
  if (!doc?.body) throw new Error("app document has no body");
  const lines = [
    `var h = globalThis.parent.__tgiannCustomApps[${JSON.stringify(entry.id)}];`,
    entry.resourceName
      ? `globalThis.resourceName = ${JSON.stringify(entry.resourceName)};`
      : "",
    `globalThis.appName = ${JSON.stringify(entry.label)};`,
    `globalThis.appIdentifier = ${JSON.stringify(entry.id)};`,
    "globalThis.formatPhoneNumber = h.formatPhoneNumber;",
    "globalThis.components = h.components;",
    "globalThis.setApp = h.setApp;",
    "globalThis.settings = h.settings;",
    "globalThis.getWindowSize = h.getWindowSize;",
  ];
  const globals = doc.createElement("script");
  globals.textContent = `(function () {\n${lines.filter(Boolean).join("\n")}\n})();`;
  doc.body.appendChild(globals);
  const bridge = doc.createElement("script");
  bridge.src = BRIDGE_URL;
  doc.body.appendChild(bridge);
}
