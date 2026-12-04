import { createAvatar } from "@dicebear/core";
import * as adventurer from "@dicebear/adventurer";
import { decodeTgiAvatar, encodeTgiAvatar, isTgiAvatarCode, type TgiAvatar } from "./tgiAvatarCode";

/* Draws a TGI Avatar as an SVG data url (DiceBear "adventurer" by Lisa Wischofsky, CC BY 4.0). Results are cached by
   code: lists show the same faces again and again. */

const MAX_CACHE = 300;
const cache = new Map<string, string>();

function avatarOf(m: TgiAvatar, background: boolean) {
  return createAvatar(adventurer, {
    hair: m.hair ? [m.hair as never] : undefined,
    hairProbability: m.hair ? 100 : 0,
    hairColor: [m.hairColor],
    skinColor: [m.skin],
    eyes: [m.eyes as never],
    eyebrows: [m.eyebrows as never],
    mouth: [m.mouth as never],
    glasses: m.glasses ? [m.glasses as never] : undefined,
    glassesProbability: m.glasses ? 100 : 0,
    earrings: m.earrings ? [m.earrings as never] : undefined,
    earringsProbability: m.earrings ? 100 : 0,
    features: m.feature ? [m.feature as never] : undefined,
    featuresProbability: m.feature ? 100 : 0,
    backgroundColor: background && m.bg ? [m.bg] : undefined,
  });
}

function remember(key: string, uri: string) {
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value as string);
  cache.set(key, uri);
  return uri;
}

/** `background: false` (or a TGI Avatar without one) leaves the circle transparent (stickers). */
export function renderTgiAvatar(m: TgiAvatar, background = true): string {
  const key = `${encodeTgiAvatar(m)}|${background ? 1 : 0}`;
  return cache.get(key) ?? remember(key, avatarOf(m, background).toDataUri());
}

const POSTER_BG = "c0e8ff";

/** Mixes a hex color toward white (amount 0-1). */
function lighten(hex: string, amount: number) {
  const n = parseInt(hex, 16);
  const channel = (shift: number) => Math.round(((n >> shift) & 255) + (255 - ((n >> shift) & 255)) * amount);
  return `#${[16, 8, 0].map((s) => channel(s).toString(16).padStart(2, "0")).join("")}`;
}

/** Portrait poster (lock screen wallpaper): the TGI Avatar's color as a soft vertical gradient and the face large in
 *  the lower half, under the clock. One SVG image, so wallpaper tone and glass sampling treat it like a photo. */
export function renderTgiAvatarPoster(m: TgiAvatar): string {
  const key = `${encodeTgiAvatar(m)}|poster`;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 1290;
  const H = 2796;
  const size = 1180;
  const bg = m.bg ?? POSTER_BG;
  const face = avatarOf({ ...m, bg: null }, false).toString().replace("<svg ", `<svg x="${(W - size) / 2}" y="${H - size - 260}" width="${size}" height="${size}" `);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighten(bg, 0.45)}"/><stop offset="1" stop-color="#${bg}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#p)"/>${face}</svg>`;
  return remember(key, `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
}

/** Picture source of an avatar value: TGI Avatar codes become their drawing, anything else passes through. */
export function avatarSrc(src: string | null | undefined): string | null | undefined {
  if (!isTgiAvatarCode(src)) return src;
  const m = decodeTgiAvatar(src);
  return m ? renderTgiAvatar(m) : null;
}
