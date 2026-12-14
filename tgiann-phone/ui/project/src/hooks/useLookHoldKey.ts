import { useEffect, useState } from "react";
import { fetchNui } from "@/lib/nui";

const NAMES: Record<string, string> = {
  LMENU: "Alt",
  RMENU: "Alt Gr",
  LCONTROL: "Ctrl",
  RCONTROL: "Ctrl",
  LSHIFT: "Shift",
  RSHIFT: "Shift",
  CAPITAL: "Caps Lock",
  TAB: "Tab",
  SPACE: "Space",
  MOUSE_MIDDLE: "Mouse 3",
  MOUSE_EXTRABTN1: "Mouse 4",
  MOUSE_EXTRABTN2: "Mouse 5",
};

/** Game key name as a readable label. */
export function keyLabel(key: string) {
  const raw = key.toUpperCase();
  if (NAMES[raw]) return NAMES[raw];
  return raw.length === 1 || /^F\d+$/.test(raw) ? raw : raw.charAt(0) + raw.slice(1).toLowerCase();
}

/** Key the player bound to hold-to-look (null when the feature is off), as a readable label. */
export function useLookHoldKey(enabled = true) {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    fetchNui<{ key?: string | null }>("lookHoldKey", {}, { mockData: { key: "LMENU" } })
      .then((res) => {
        if (!alive || !res?.key) return;
        setKey(keyLabel(res.key));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [enabled]);
  return key;
}
