/** Sample media of the browser mocks (tgiann-phone/web/shared/demo-media: GTA screenshots, crops and short
 *  clips): served at /demo-media by vite dev, copied next to the page in the website demo. No outside URLs. */
const media = (file: string) => new URL(`demo-media/${file}`, document.baseURI).href;

const pick = (n: number, count: number) => (((Math.abs(Math.trunc(n)) - 1) % count) + count) % count + 1;

/** A stable number for a text seed ("kiwitter-nova" -> 1..). */
export const seedOf = (seed: string) => [...seed].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);

export const mockPhoto = (n: number | string) => media(`photo${pick(typeof n === "string" ? seedOf(n) : n, 16)}.webp`);
export const mockAvatar = (n: number | string) => media(`avatar${pick(typeof n === "string" ? seedOf(n) : n, 16)}.webp`);
export const mockClip = (n: number) => media(`clip${pick(n, 17)}.mp4`);
export const mockClipPoster = (n: number) => media(`clip${pick(n, 17)}.webp`);
