const ICONS = import.meta.glob<string>("/src/assets/keys/*.svg", { eager: true, query: "?url", import: "default" });

const NAMED: Record<string, string> = {
  LMENU: "alt",
  RMENU: "alt",
  LCONTROL: "ctrl",
  RCONTROL: "ctrl",
  LSHIFT: "shift",
  RSHIFT: "shift",
  CAPITAL: "capsLock",
  TAB: "tab",
  SPACE: "space",
  RETURN: "enter",
  BACK: "backspace",
  ESCAPE: "esc",
  DELETE: "delete",
  INSERT: "insert",
  HOME: "home",
  END: "end",
  PAGEUP: "pageUp",
  PAGEDOWN: "pageDown",
  UP: "arrowUp",
  DOWN: "arrowDown",
  LEFT: "arrowLeft",
  RIGHT: "arrowRight",
};

/** Key art for a game key name; undefined for keys without one (mouse buttons, numpad). */
export function keyIcon(key: string): string | undefined {
  const raw = key.toUpperCase();
  const name = NAMED[raw] ?? (/^F\d+$/.test(raw) ? `f${raw.slice(1)}` : /^\d$/.test(raw) ? `num${raw}` : /^[A-Z]$/.test(raw) ? raw.toLowerCase() : null);
  return name ? ICONS[`/src/assets/keys/${name}Key.svg`] : undefined;
}
