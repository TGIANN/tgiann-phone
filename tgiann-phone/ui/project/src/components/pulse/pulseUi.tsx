import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import Tooltip from "@/components/Tooltip";

export const PULSE_MUTED = "#a3a3a3";
export const PULSE_RED = "#ef4444";
export const PULSE_RED_DEEP = "#dc2626";
export const PULSE_GREEN = "#16b364";
export const PULSE_BLUE = "#0089ff";
export const PULSE_ORANGE = "#f7a815";
export const PULSE_DARK_BUTTON = "#262626";

export const PULSE_TITLE = "truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] tracking-[calc(var(--u)*-0.18)] text-white";
export const PULSE_SUBTITLE = "truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] tracking-[calc(var(--u)*-0.12)] text-[#a3a3a3]";

export type PulseButtonTone = "light" | "dark" | "danger" | "accept";

const TONES: Record<PulseButtonTone, CSSProperties> = {
  light: { background: "#ffffff", color: "#000000" },
  dark: { background: PULSE_DARK_BUTTON, color: "#ffffff" },
  danger: { background: PULSE_RED_DEEP, color: "#ffffff" },
  accept: { background: PULSE_GREEN, color: "#ffffff" },
};

interface PulseRoundButtonProps {
  label: string;
  tone: PulseButtonTone;
  onPress: () => void;
  disabled?: boolean;
  /** Diameter in u (default 44). */
  size?: number;
  style?: CSSProperties;
  children: ReactNode;
}

/** Round control of an expanded pulse view (44u unless sized), with a hover label. */
export function PulseRoundButton({ label, tone, onPress, disabled, size = 44, style, children }: PulseRoundButtonProps) {
  return (
    <Tooltip label={label} side="bottom">
      <button
        type="button"
        aria-label={label}
        aria-disabled={disabled || undefined}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) onPress();
        }}
        className={cn(
          "grid shrink-0 place-items-center rounded-full transition duration-150",
          disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer hover:scale-105 active:scale-95"
        )}
        style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})`, ...TONES[tone], ...style }}
      >
        {children}
      </button>
    </Tooltip>
  );
}

/** Red stop square in a ringed circle (voice memo). */
export function PulseStopButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PulseRoundButton label={label} tone="dark" onPress={onPress} style={{ background: "transparent", boxShadow: "inset 0 0 0 calc(var(--u) * 1) #e5e5e5" }}>
      <span className="size-[calc(var(--u)*18)] rounded-[calc(var(--u)*4)]" style={{ background: PULSE_RED }} />
    </PulseRoundButton>
  );
}
