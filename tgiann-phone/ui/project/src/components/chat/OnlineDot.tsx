import { useChatTheme } from "@/components/chat/useChatTheme";

/** Green presence dot on an avatar's top-right edge, ringed in the surface color. */
export default function OnlineDot({ size, ring }: { size: number; ring: string }) {
  const { colors } = useChatTheme();
  const d = `calc(var(--u) * ${size})`;
  return (
    <span
      className="absolute right-0 top-0 rounded-full"
      style={{ width: d, height: d, background: colors.onlineDot, boxShadow: `0 0 0 calc(var(--u) * ${Math.max(1.5, size * 0.25)}) ${ring}` }}
    />
  );
}
