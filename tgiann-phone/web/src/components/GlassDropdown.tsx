import type { CSSProperties, ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import Popover, { type PopoverOrigin } from "@/components/Popover";

export interface GlassDropdownItem {
  key: string;
  label: string;
  /** Leading glyph (sized by the caller). */
  icon?: ReactNode;
  /** Destructive row: red label and icon. */
  danger?: boolean;
}

interface GlassDropdownProps {
  open: boolean;
  onClose: () => void;
  items: readonly GlassDropdownItem[];
  selected?: string;
  onSelect: (key: string) => void;
  /** Matches GlassButton: "glass" frosted dark (default) or solid "white". */
  variant?: "glass" | "white";
  /** Positions the menu card (absolute offsets, e.g. "right-[..] top-[..]"). */
  className?: string;
  /** Extra card style (measured anchor offsets). */
  style?: CSSProperties;
  /** Anchor corner the menu grows out of. */
  origin?: PopoverOrigin;
}

const DANGER = "#f4212e";

/** Frosted dropdown in the GlassButton design language. Renders its own backdrop. */
export default function GlassDropdown({ open, onClose, items, selected, onSelect, variant = "glass", className, style, origin = "top right" }: GlassDropdownProps) {
  const white = variant === "white";

  return (
    <Popover
      open={open}
      onClose={onClose}
      origin={origin}
      className={cn("w-[calc(var(--u)*170)] overflow-hidden rounded-[calc(var(--u)*14)]", className)}
      style={{
        ...(white
          ? { background: "#ffffff", boxShadow: "0 calc(var(--u) * 12) calc(var(--u) * 36) rgba(0,0,0,0.4)" }
          : { background: "#212429", border: "1px solid rgba(255,255,255,0.09)", boxShadow: "0 calc(var(--u) * 12) calc(var(--u) * 36) rgba(0,0,0,0.5)" }),
        ...style,
      }}
    >
      {items.map((item, i) => (
        <button
          key={item.key}
          onClick={() => {
            onSelect(item.key);
            onClose();
          }}
          className={cn(
            "flex h-[calc(var(--u)*44)] w-full cursor-pointer items-center gap-[calc(var(--u)*10)] px-[calc(var(--u)*16)] transition duration-100",
            white ? "hover:bg-black/[0.05] active:bg-black/[0.09]" : "hover:bg-white/[0.07] active:bg-white/[0.12]"
          )}
          style={{
            color: item.danger ? DANGER : white ? "rgba(17,17,17,1)" : "rgba(255,255,255,0.92)",
            borderTop: i > 0 ? `1px solid ${white ? "rgba(17,17,17,0.08)" : "rgba(255,255,255,0.07)"}` : undefined,
          }}
        >
          {item.icon && <span className="flex shrink-0">{item.icon}</span>}
          <span className="min-w-0 flex-1 truncate text-left text-[calc(var(--u)*14)] font-medium">{item.label}</span>
          {selected === item.key && <Check className="w-[calc(var(--u)*16)] text-[#0089ff]" strokeWidth={2.5} />}
        </button>
      ))}
    </Popover>
  );
}
