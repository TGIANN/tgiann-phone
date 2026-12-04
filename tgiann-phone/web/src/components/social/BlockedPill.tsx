import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";

/** Replaces Follow on a profile the viewer blocked: red outline "Blocked", "Unblock" under the pointer; press asks to unblock. */
export default function BlockedPill({ onPress }: { onPress: () => void }) {
  const t = useSocialTheme();
  const lang = useLang();
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      onClick={onPress}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      className="h-[calc(var(--u)*34)] min-w-[calc(var(--u)*92)] cursor-pointer rounded-full px-[calc(var(--u)*16)] text-[calc(var(--u)*15)] font-semibold transition duration-150 active:scale-96"
      style={{ border: `1px solid ${t.danger}`, color: hover ? "#ffffff" : t.danger, background: hover ? t.danger : "transparent" }}
    >
      {lang(hover ? "UI_SOCIAL_UNBLOCK" : "UI_SOCIAL_BLOCKED")}
    </button>
  );
}
