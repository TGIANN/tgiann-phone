import { createContext, useContext } from "react";
import { LARGE_W } from "@/lib/windows";

/** Size of the window an app is drawn in, in u. */
export interface PaneSize {
  w: number;
  h: number;
  large: boolean;
  /** The window shares the screen with another one. */
  split: boolean;
  appId: string | null;
}

export const PHONE_PANE: PaneSize = { w: 394, h: 848, large: false, split: false, appId: null };

export const PaneSizeContext = createContext<PaneSize>(PHONE_PANE);

export const usePaneSize = () => useContext(PaneSizeContext);

export const isLargeWidth = (w: number) => w >= LARGE_W;
