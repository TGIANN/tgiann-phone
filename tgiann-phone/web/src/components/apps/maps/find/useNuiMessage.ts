import { useEffect, useRef } from "react";

/** NUI message listener that also hears window messages in the browser (fivem-nui-react's useNuiEvent only replays mock data there). */
export function useNuiMessage<T>(action: string, handler: (data: T) => void) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    const listener = (event: MessageEvent) => {
      const message = event.data as { action?: unknown; data?: T } | null;
      if (message?.action === action) ref.current(message.data as T);
    };
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, [action]);
}
