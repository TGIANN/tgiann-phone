import { createContext, useContext } from "react";

/** True inside app-switcher preview cards — apps must skip game side effects
 *  (camera mode, focus grabs...) when rendered as a live miniature. */
export const AppPreviewContext = createContext(false);

export const useIsAppPreview = () => useContext(AppPreviewContext);
