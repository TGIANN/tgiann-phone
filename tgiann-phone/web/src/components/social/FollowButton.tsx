import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import { cn } from "@/lib/utils";

interface FollowButtonProps {
  following: boolean;
  onPress: () => void;
  busy?: boolean;
  className?: string;
}

/** Follow pill: accent fill to follow; outlined "Following" that turns into a red "Unfollow" under the pointer. */
export default function FollowButton({ following, onPress, busy = false, className }: FollowButtonProps) {
  const t = useSocialTheme();
  const lang = useLang();
  const [hover, setHover] = useState(false);
  const unfollow = following && hover;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onPress();
      }}
      disabled={busy}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      className={cn(
        "h-[calc(var(--u)*34)] min-w-[calc(var(--u)*92)] cursor-pointer rounded-full px-[calc(var(--u)*16)] text-[calc(var(--u)*15)] font-semibold transition duration-150 active:scale-96 disabled:cursor-default disabled:opacity-60",
        !following && "hover:brightness-110",
        className
      )}
      style={
        following
          ? { border: `1px solid ${unfollow ? "rgba(244,33,46,0.5)" : t.divider}`, color: unfollow ? t.danger : t.text, background: unfollow ? "rgba(244,33,46,0.1)" : "transparent" }
          : { background: t.accent, color: "#ffffff" }
      }
    >
      {following ? lang(unfollow ? "UI_SOCIAL_UNFOLLOW" : "UI_SOCIAL_FOLLOWING") : lang("UI_SOCIAL_FOLLOW")}
    </button>
  );
}
