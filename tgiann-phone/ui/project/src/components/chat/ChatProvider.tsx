import type { ReactNode } from "react";
import { ChatAdapterContext, type ChatAdapter } from "@/components/chat/ChatContext";

/** Wraps one messaging app's screens with its adapter. */
export default function ChatProvider({ adapter, children }: { adapter: ChatAdapter; children: ReactNode }) {
  return <ChatAdapterContext.Provider value={adapter}>{children}</ChatAdapterContext.Provider>;
}
