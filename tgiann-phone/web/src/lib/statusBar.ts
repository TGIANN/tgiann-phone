import type { RootState } from "@/app/store";

/** The camera owns its whole viewport: no status bar there. */
export const statusBarOff = (activeApp: string | null) => activeApp === "camera";

/** The status bar is gone or fading out for the app switcher: what lives on it (the pulse pet) steps aside too. */
export const selectStatusBarAway = (s: RootState) => statusBarOff(s.phone.activeApp) || s.phone.appSwitcherOpen;
