/* Lock screen notification surfaces wear the quick action buttons' material (LockScreen `QuickButton`): the wallpaper
   blurred 24u under a white 15% tint, flat, no refraction or rim light. Cards, the lips of a collapsed stack and the
   clear button share it; the expand button inside a card is the same tint without a blur of its own. Without the blur
   setting they fall back to the quick buttons' plain tint. */

/** Card and clear button. */
export const notifGlass = (blurFx: boolean) =>
  blurFx ? "backdrop-blur-[calc(var(--u)*24)] bg-[rgba(255,255,255,0.15)]" : "bg-[rgba(255,255,255,0.2)]";

export const NOTIF_GLASS_HOVER = "hover:bg-[rgba(255,255,255,0.22)]";

/** A lip of the stack behind a card: the same glass a step dimmer. */
export const notifLip = (blurFx: boolean) =>
  blurFx ? "backdrop-blur-[calc(var(--u)*24)] bg-[rgba(255,255,255,0.09)]" : "bg-[rgba(255,255,255,0.13)]";

/** Round control inside a card: the glass tint, hover and press steps. */
export const NOTIF_CONTROL =
  "rounded-full bg-[rgba(255,255,255,0.15)] text-white transition-colors duration-150 hover:bg-[rgba(255,255,255,0.24)] active:bg-[rgba(255,255,255,0.3)]";
