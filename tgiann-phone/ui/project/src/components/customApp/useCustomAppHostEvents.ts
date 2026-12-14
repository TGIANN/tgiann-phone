import { useEffect } from "react";
import { useStore } from "react-redux";
import type { RootState } from "@/app/store";
import {
  selectLbSettings,
  type LbSettings,
} from "@/components/customApp/lbSettings";
import { setFrameLoaded } from "@/components/customApp/hostStore";
import {
  flushPending,
  forEachBootstrapped,
  frameIdForSource,
  postToFrames,
} from "@/components/customApp/frameRegistry";
import { setDocumentTheme } from "@/components/customApp/bootstrap";

interface BridgeMessage {
  __tgiannPhone?: string;
}

interface NuiMessage {
  action?: string;
  data?: { id?: unknown; message?: unknown };
}

/**
 * Host wiring for mounted custom app iframes: bridge messages (componentsLoaded, Escape),
 * the customAppMessage NUI event and settings pushes ({type: "settingsUpdated"} + body data-theme).
 */
export function useCustomAppHostEvents() {
  const store = useStore<RootState>();

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const frameId = frameIdForSource(e.source);
      if (frameId) {
        const kind = (e.data as BridgeMessage | null)?.__tgiannPhone;
        if (kind === "loaded") {
          setFrameLoaded(frameId, true);
          flushPending(frameId);
        } else if (kind === "escape")
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        return;
      }
      const nui = e.data as NuiMessage | null;
      if (
        nui?.action !== "customAppMessage" ||
        typeof nui.data?.id !== "string"
      )
        return;
      postToFrames(nui.data.id, nui.data.message);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    let last: LbSettings = selectLbSettings(store.getState());
    return store.subscribe(() => {
      const settings = selectLbSettings(store.getState());
      if (settings === last) return;
      const themeChanged = settings.display.theme !== last.display.theme;
      last = settings;
      forEachBootstrapped((_, frame) => {
        frame.contentWindow?.postMessage(
          { type: "settingsUpdated", settings },
          "*",
        );
        if (themeChanged) setDocumentTheme(frame, settings.display.theme);
      });
    });
  }, [store]);
}
