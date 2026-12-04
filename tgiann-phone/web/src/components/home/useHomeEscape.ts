import { useEffect, useRef } from "react";

/**
 * Escape for the home screen (cancel drag, close menu / folder, leave edit mode). Listens in the
 * capture phase so a handled Escape never reaches the global "put the phone away" listener.
 * `handler` returns true when it consumed the key.
 */
export function useHomeEscape(handler: () => boolean) {
  const h = useRef(handler);

  useEffect(() => {
    h.current = handler;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (!h.current()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
}
