import type { ButtonHTMLAttributes, ReactNode } from "react";
import Tooltip from "@/components/Tooltip";
import { cn } from "@/lib/utils";

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Tooltip + accessible name. */
  label: string;
  children: ReactNode;
  /** Diameter in u. */
  size?: number;
  bg?: string;
  color?: string;
  side?: "top" | "bottom" | "left" | "right";
}

/** Round icon-only control with a hover label. */
export default function IconButton({ label, children, size = 34, bg, color, side = "bottom", className, style, ...rest }: IconButtonProps) {
  return (
    <Tooltip label={label} side={side} className="inline-flex shrink-0">
      <button
        type="button"
        aria-label={label}
        {...rest}
        className={cn("flex cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-80 active:scale-92 disabled:cursor-default disabled:opacity-40", className)}
        style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})`, background: bg, color, ...style }}
      >
        {children}
      </button>
    </Tooltip>
  );
}
