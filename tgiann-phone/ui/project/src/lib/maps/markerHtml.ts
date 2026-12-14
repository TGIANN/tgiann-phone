import { Marker } from "maplibre-gl";

export const MAP_ACCENT = "#0089ff";

/** Sizes follow the phone unit; custom app iframes have no --u and fall back to px. */
const u = (n: number) => `calc(var(--u, 1px) * ${n})`;

const NAV_ARROW = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="${MAP_ACCENT}" stroke="${MAP_ACCENT}" stroke-width="1.6" stroke-linejoin="round"><polygon points="12 2 19 21 12 17 5 21 12 2"/></svg>`;
const PIN = (fill: string, dot: string) =>
  `<svg viewBox="0 0 24 24" width="100%" height="100%"><path fill="${fill}" d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3" fill="${dot}"/></svg>`;

const disc = (dark: boolean) =>
  dark
    ? `background:rgba(31,34,40,0.92);border:1px solid #1f2228;box-shadow:inset 0 ${u(4)} ${u(12)} rgba(255,255,255,0.25),0 ${u(4)} ${u(12)} rgba(0,0,0,0.3);`
    : `background:rgba(255,255,255,0.92);box-shadow:0 ${u(4)} ${u(12)} rgba(37,99,235,0.25);`;

const centered = (size: number) => `position:absolute;left:0;top:0;width:${u(size)};height:${u(size)};margin-left:${u(-size / 2)};margin-top:${u(-size / 2)};`;

/** Player marker: glow, disc and a heading arrow (`.maps-self-arrow`, rotated by the caller). */
export function selfMarkerHtml(dark: boolean): string {
  return (
    `<div style="${centered(60)}border-radius:50%;background:radial-gradient(circle,rgba(0,137,255,0.32) 0%,rgba(0,137,255,0) 70%);pointer-events:none"></div>` +
    `<div style="${centered(40)}border-radius:50%;display:flex;align-items:center;justify-content:center;${disc(dark)}">` +
    `<div class="maps-self-arrow" style="width:${u(22)};height:${u(22)};will-change:transform">${NAV_ARROW}</div></div>`
  );
}

/** Route destination: the same disc with a pin. */
export function destinationMarkerHtml(dark: boolean): string {
  return (
    `<div style="${centered(60)}border-radius:50%;background:radial-gradient(circle,rgba(0,137,255,0.28) 0%,rgba(0,137,255,0) 70%);pointer-events:none"></div>` +
    `<div style="${centered(40)}border-radius:50%;display:flex;align-items:center;justify-content:center;${disc(dark)}">` +
    `<div style="width:${u(24)};height:${u(24)}">${PIN(MAP_ACCENT, dark ? "#1f2228" : "#ffffff")}</div></div>`
  );
}

/** Selected point: a blue pin standing on the point. */
export function selectedPinHtml(): string {
  return `<div style="position:absolute;left:0;top:0;width:${u(34)};height:${u(34)};margin-left:${u(-17)};margin-top:${u(-32)};filter:drop-shadow(0 ${u(3)} ${u(4)} rgba(0,0,0,0.35))">${PIN(MAP_ACCENT, "#ffffff")}</div>`;
}

const escapeAttr = (text: string) => text.replace(/[&"<>]/g, (c) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[c] ?? c);

/** Custom app location: its image in a white ring, else a pin. */
export function locationMarkerHtml(image?: string): string {
  if (!image) return selectedPinHtml();
  return `<div style="${centered(36)}border-radius:50%;background:#fff;padding:${u(2)};box-shadow:0 ${u(3)} ${u(10)} rgba(0,0,0,0.35);box-sizing:border-box"><img src="${escapeAttr(image)}" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover;display:block"/></div>`;
}

/** Zero-size MapLibre marker: the html centres itself on the point. */
export function htmlMarker(html: string, { className = "", zIndex = 0, doc = document }: { className?: string; zIndex?: number; doc?: Document } = {}) {
  const element = doc.createElement("div");
  element.className = `maps-marker ${className}`.trim();
  element.innerHTML = html;
  if (zIndex) element.style.zIndex = String(zIndex);
  return new Marker({ element, anchor: "center" });
}
