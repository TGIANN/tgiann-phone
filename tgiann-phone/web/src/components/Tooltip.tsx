import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Tooltip as TooltipRoot, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface TooltipProps {
  label: string;
  /** Rich body (rows, icons) drawn as a card instead of the one-line label. */
  content?: ReactNode;
  children: ReactNode;
  /** Where the bubble sits relative to the child (flips when there is no room). */
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
  style?: CSSProperties;
  /** The child itself is the trigger (one element that takes a ref and pointer props), no wrapper span. */
  asChild?: boolean;
  /** Bubble beside the phone instead of on the screen (controls on the frame). */
  outside?: boolean;
}

/** Hover label for icon-only controls: shadcn/radix tooltip in the phone skin.
 *  Short delay so passing the pointer over a row does not flash labels; a press hides it (also when the child is a menu trigger). */
export default function Tooltip({ label, content, children, side = "top", className, style, asChild = false, outside = false }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const pressed = useRef(false);
  if (asChild && !label) return children;
  const body = (
    <TooltipContent side={side} variant={content ? "card" : "pill"} outside={outside} sideOffset={outside ? 14 : 8}>
      {content ?? label}
    </TooltipContent>
  );
  if (asChild)
    return (
      <TooltipProvider delayDuration={350} skipDelayDuration={200}>
        <TooltipRoot>
          <TooltipTrigger asChild>{children}</TooltipTrigger>
          {body}
        </TooltipRoot>
      </TooltipProvider>
    );
  return (
    <TooltipProvider delayDuration={350} skipDelayDuration={200}>
      <TooltipRoot open={open} onOpenChange={(next) => setOpen(next && !pressed.current)}>
        <TooltipTrigger asChild>
          <span
            className={className ?? "inline-flex"}
            style={style}
            onPointerDownCapture={() => {
              pressed.current = true;
              setOpen(false);
            }}
            onPointerLeave={() => {
              pressed.current = false;
            }}
          >
            {children}
          </span>
        </TooltipTrigger>
        {body}
      </TooltipRoot>
    </TooltipProvider>
  );
}
