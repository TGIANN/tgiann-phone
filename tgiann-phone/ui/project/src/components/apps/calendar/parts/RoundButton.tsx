import type { LucideIcon } from "lucide-react";
import Tooltip from "@/components/Tooltip";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";

interface RoundButtonProps {
  icon: LucideIcon;
  /** Tooltip + accessible name. */
  label: string;
  onPress: () => void;
  side?: "top" | "bottom" | "left" | "right";
}

/** 44u round header control (menu, search, bell, back, calendar) from the Figma headers. */
export default function RoundButton({ icon: Icon, label, onPress, side = "bottom" }: RoundButtonProps) {
  const t = useCalendarTheme();
  return (
    <Tooltip label={label} side={side} className="inline-flex shrink-0">
      <button
        type="button"
        aria-label={label}
        onClick={onPress}
        className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full outline-none transition duration-150 hover:opacity-80 active:scale-92"
        style={{ background: t.button, boxShadow: t.buttonShadow, color: t.buttonIcon, outlineColor: t.accent }}
      >
        <Icon strokeWidth={1.6} className="size-[calc(var(--u)*24)]" />
      </button>
    </Tooltip>
  );
}
