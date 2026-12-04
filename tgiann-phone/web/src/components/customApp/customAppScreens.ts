import { createElement, type ComponentType } from "react";
import { getCustomApp } from "@/lib/apps";
import CustomAppScreen from "@/components/customApp/CustomAppScreen";

const screens = new Map<string, ComponentType>();

/** Screen for a registered custom app with a `ui`, one stable component per id. */
export function customAppScreen(appId: string): ComponentType | undefined {
  const entry = getCustomApp(appId);
  if (!entry?.ui || !entry.enabled) return undefined;
  let screen = screens.get(appId);
  if (!screen) {
    const Screen = () => createElement(CustomAppScreen, { appId });
    Screen.displayName = `CustomAppScreen(${appId})`;
    screens.set(appId, Screen);
    screen = Screen;
  }
  return screen;
}
