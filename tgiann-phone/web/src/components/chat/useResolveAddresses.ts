import { useEffect, useRef } from "react";
import { useChatAdapter } from "@/components/chat/ChatContext";

const BATCH_MS = 150;

/** Hands addresses on screen to the adapter's `resolveAddresses`: each one once per mount, batched. No-op without the hook. */
export function useResolveAddresses(addresses: readonly string[]) {
  const { resolveAddresses } = useChatAdapter();
  const asked = useRef(new Set<string>());
  const key = addresses.join("|");

  useEffect(() => {
    if (!resolveAddresses) return;
    const fresh = [...new Set(key.split("|"))].filter((a) => a && !asked.current.has(a));
    if (fresh.length === 0) return;
    const id = window.setTimeout(() => {
      for (const a of fresh) asked.current.add(a);
      resolveAddresses(fresh);
    }, BATCH_MS);
    return () => window.clearTimeout(id);
  }, [key, resolveAddresses]);
}
