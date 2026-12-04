/** Built-in tiles live in tgiann-phone-lib (tgiann-phone-apps uses them too); the dev server serves that folder at /maptiles. */
export const BUILTIN_TILE_TEMPLATE = __PHONE_MOCK__ ? "./maptiles/{style}/{z}/{x}/{y}.webp" : "https://cfx-nui-tgiann-phone-lib/maptiles/{style}/{z}/{x}/{y}.webp";
