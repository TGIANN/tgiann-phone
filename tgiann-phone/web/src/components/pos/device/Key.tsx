import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type KeyTone = "digit" | "fn" | "amber" | "green" | "grey";

const TONE: Record<KeyTone, string> = {
  digit: "bg-[#2a2c31] text-white enabled:hover:bg-[#303237] enabled:active:bg-[#1d1e22]",
  fn: "bg-[#2a2c31] text-[rgba(255,255,255,0.7)] enabled:hover:bg-[#303237] enabled:hover:text-white enabled:active:bg-[#1d1e22]",
  amber: "bg-[#ff9f0a] text-[#2b1a00] enabled:hover:bg-[#f09508] enabled:active:bg-[#cc7f08]",
  green: "bg-[#36ff9f] text-[#0d2419] enabled:hover:bg-[#2bd07f] enabled:active:bg-[#25b56e]",
  grey: "bg-[#45484e] text-white enabled:hover:bg-[#4d5057] enabled:active:bg-[#35373c]",
};

const KEY_SHADOW = "inset 0 0.1vh 0 rgba(255,255,255,0.14), 0 0.3vh 0 rgba(0,0,0,0.55), 0 0.6vh 1vh rgba(0,0,0,0.35)";

/** Physical terminal key; never takes focus from the description field. */
export default function Key({ children, tone = "digit", onPress, disabled, label, className }: { children: ReactNode; tone?: KeyTone; onPress: () => void; disabled?: boolean; label?: string; className?: string }) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      title={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
      className={cn(
        "flex h-full min-w-0 cursor-pointer items-center justify-center rounded-[1.2vh] leading-none transition-[transform,background-color,color,opacity,translate,scale,rotate] duration-150 select-none enabled:active:scale-96 disabled:cursor-default disabled:opacity-35",
        TONE[tone],
        className
      )}
      style={{ boxShadow: KEY_SHADOW }}
    >
      {children}
    </button>
  );
}
