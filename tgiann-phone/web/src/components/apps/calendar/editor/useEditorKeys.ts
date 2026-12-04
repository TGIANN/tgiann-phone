import type { KeyboardEvent, RefObject } from "react";

/**
 * Keys typed into editor fields never reach the phone's window listeners (Esc would put the phone away).
 * Enter in a single-line field jumps to the next field, and submits from the last one; Ctrl+Enter submits from anywhere.
 */
export function useEditorKeys(rootRef: RefObject<HTMLElement | null>, submit: () => void) {
  return (e: KeyboardEvent<HTMLElement>) => {
    const el = e.target as HTMLElement;
    if (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA") return;
    e.stopPropagation();
    const root = rootRef.current;
    if (!root || !root.contains(el)) return;
    if (e.key === "Escape") {
      el.blur();
      return;
    }
    if (e.key !== "Enter") return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      el.blur();
      submit();
      return;
    }
    if (el.tagName === "TEXTAREA") return;
    e.preventDefault();
    const fields = Array.from(root.querySelectorAll<HTMLElement>("input[data-field], textarea[data-field]"));
    const next = fields[fields.indexOf(el) + 1];
    if (next) next.focus();
    else {
      el.blur();
      submit();
    }
  };
}

/** Scrolls the form so the first inline error sits in the upper third (only the form scrolls, never the phone). */
export function revealFirstError(root: HTMLElement | null) {
  const alert = root?.querySelector<HTMLElement>("[role=alert]");
  if (!root || !alert) return;
  const top = alert.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
  root.scrollTo({ top: Math.max(0, top - root.clientHeight / 3), behavior: "smooth" });
}
