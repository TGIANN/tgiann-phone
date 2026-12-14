import { useEffect, useEffectEvent } from "react";

type KeyHandler = (e: KeyboardEvent) => void;

export interface KeyMap {
  /** Fired for 0-9 from both the top row and the numpad. */
  onDigit?: (digit: number, e: KeyboardEvent) => void;
  /** Exact `e.key` matches, e.g. { Backspace: fn, Escape: fn, Enter: fn } */
  keys?: Record<string, KeyHandler>;
}

/**
 * Central keyboard listener. Every component that needs keys registers through
 * this hook — never call window.addEventListener("keydown") directly.
 * Handlers go through an effect event, so the listener stays stable while callbacks
 * always see fresh state.
 */
export function useKeys(map: KeyMap, enabled = true) {
  const dispatchKey = useEffectEvent((e: KeyboardEvent) => {
    if (map.onDigit && e.key >= "0" && e.key <= "9") map.onDigit(Number(e.key), e);
    map.keys?.[e.key]?.(e);
  });

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => dispatchKey(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}
