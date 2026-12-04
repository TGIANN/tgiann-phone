import Avatar from "@/components/Avatar";
import { useChatAdapter } from "@/components/chat/ChatContext";

/** Small avatar beside incoming bubbles; an empty slot keeps the streak aligned. */
export default function SenderAvatar({ address, visible }: { address: string; visible: boolean }) {
  const { useDisplayName, useAvatar } = useChatAdapter();
  const name = useDisplayName(address);
  const avatar = useAvatar(address);
  if (!visible) return <span className="size-[calc(var(--u)*28)] shrink-0" />;
  return <Avatar src={avatar} name={name} initialSize={12} className="mb-[calc(var(--u)*20)] size-[calc(var(--u)*28)] shrink-0" />;
}
