import type { ReactNode } from "react";
import Tooltip from "@/components/Tooltip";
import { cn } from "@/lib/utils";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

/** Bottom inset of the tab bar and the round primary button above it (u). */
export const CLOCK_BAR_H = 84;
export const FAB_SIZE = 68;
export const FAB_BOTTOM = CLOCK_BAR_H + 20;
/** Scroll padding so the last card clears the primary button. */
export const LIST_END_PAD = FAB_SIZE + 40;

interface SwitchProps {
  on: boolean;
  onToggle: (on: boolean) => void;
  label: string;
  t: ClockTheme;
  className?: string;
}

/** switch (42 x 24u) in the clock accent, transform-only knob. */
export function ClockSwitch({ on, onToggle, label, t, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onToggle(!on);
      }}
      className={cn("relative h-[calc(var(--u)*24)] w-[calc(var(--u)*42)] shrink-0 cursor-pointer rounded-full transition duration-200 active:scale-95", className)}
      style={{ background: on ? t.accent : t.switchOff }}
    >
      <span
        className="absolute top-[calc(var(--u)*2)] left-[calc(var(--u)*2)] size-[calc(var(--u)*20)] rounded-full bg-white shadow-[0_calc(var(--u)*1)_calc(var(--u)*3)_rgba(0,0,0,0.25)] transition-transform duration-200 ease-out"
        style={{ transform: on ? "translateX(calc(var(--u) * 18))" : "translateX(0)" }}
      />
    </button>
  );
}

interface FabProps {
  label: string;
  onPress: () => void;
  t: ClockTheme;
  children: ReactNode;
  disabled?: boolean;
  /** Centered above the tab bar (default) or placed by the caller. */
  floating?: boolean;
}

/** Round accent button (68u): add, start, pause. */
export function Fab({ label, onPress, t, children, disabled, floating = true }: FabProps) {
  const button = (
    <Tooltip label={label} side="top" className="inline-flex">
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onPress}
        className="flex size-[calc(var(--u)*68)] cursor-pointer items-center justify-center rounded-full text-white shadow-[0_calc(var(--u)*8)_calc(var(--u)*20)_rgba(0,137,255,0.3)] transition duration-150 hover:brightness-110 active:scale-94 disabled:cursor-default disabled:opacity-40 disabled:hover:brightness-100"
        style={{ background: t.accent }}
      >
        {children}
      </button>
    </Tooltip>
  );
  if (!floating) return button;
  return (
    <div className="absolute left-1/2 z-10" style={{ bottom: `calc(var(--u) * ${FAB_BOTTOM})`, transform: "translateX(-50%)" }}>
      {button}
    </div>
  );
}

interface RoundProps {
  label: string;
  onPress: () => void;
  t: ClockTheme;
  children: ReactNode;
  disabled?: boolean;
}

/** 44u side control beside the primary button (lap, reset, cancel). */
export function RoundButton({ label, onPress, t, children, disabled }: RoundProps) {
  return (
    <Tooltip label={label} side="top" className="inline-flex">
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onPress}
        className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-80 active:scale-92 disabled:cursor-default disabled:opacity-35 disabled:hover:opacity-35"
        style={{ background: t.card, color: t.text, boxShadow: t.cardShadow }}
      >
        {children}
      </button>
    </Tooltip>
  );
}
