import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { TOOLTIP_LOOK, useTooltipLook } from "@/components/ui/tooltipLook";

/* shadcn Tooltip re-skinned for the phone: portaled into the phone screen, an capsule that follows the
   light/dark theme with an arrow at the trigger, collision-aware placement from floating-ui. No enter animation:
   scale/opacity keyframes leave trails in old CEF. */

const TooltipProvider = TooltipPrimitive.Provider;
const Tooltip = TooltipPrimitive.Root;
const TooltipTrigger = TooltipPrimitive.Trigger;

const phoneRoot = () => document.querySelector<HTMLElement>(".phone-root") ?? undefined;

interface TooltipContentProps extends ComponentProps<typeof TooltipPrimitive.Content> {
  /** "pill": one short line. "card": a panel of rows (the body brings its own inner padding). */
  variant?: "pill" | "card";
  /** Drawn outside the screen, beside the phone (the frame's side buttons): portaled to the page with the phone's
   *  unit, always dark (it sits over the game), placed against the game window instead of the screen. */
  outside?: boolean;
}

/** The page has no --u or phone font: copy them from the phone root (plain px off its width) the moment the bubble
 *  mounts. Measured then, not at render: the frame's side buttons render before the phone root exists. */
function carryPhoneUnit(el: HTMLElement | null) {
  const root = phoneRoot();
  if (!el || !root) return;
  el.style.setProperty("--u", `${root.getBoundingClientRect().height / 844}px`);
  el.style.fontFamily = getComputedStyle(root).fontFamily;
}

function TooltipContent({ className, sideOffset = 8, collisionPadding = 8, variant = "pill", outside = false, style, children, ...props }: TooltipContentProps) {
  "use no memo";
  const themed = useTooltipLook();
  const look = outside ? TOOLTIP_LOOK.dark : themed;
  const root = phoneRoot();
  return (
    <TooltipPrimitive.Portal container={outside ? document.body : root}>
      <TooltipPrimitive.Content
        ref={outside ? carryPhoneUnit : undefined}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        collisionBoundary={outside ? [] : (root ?? null)}
        className={cn(
          "z-50 max-w-[calc(var(--u)*250)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-semibold tracking-[-0.01em] select-none",
          variant === "pill"
            ? "rounded-[calc(var(--u)*15)] px-[calc(var(--u)*12)] py-[calc(var(--u)*6)]"
            : "rounded-[calc(var(--u)*20)] p-[calc(var(--u)*6)]",
          className
        )}
        style={{
          background: look.bg,
          color: look.text,
          boxShadow: `inset 0 0 0 calc(var(--u) * 0.5) ${look.ring}, 0 calc(var(--u) * 8) calc(var(--u) * 24) ${look.shadow}, 0 calc(var(--u) * 1) calc(var(--u) * 3) rgba(0,0,0,0.12)`,
          ...style,
        }}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow asChild width={14} height={7}>
          {/* Overlaps the capsule edge by a hair so its ring line does not cross the arrow base */}
          <svg viewBox="0 0 14 7" className="block h-[calc(var(--u)*7)] w-[calc(var(--u)*14)] translate-y-[calc(var(--u)*-0.5)] overflow-visible">
            <path d="M0 0 L5.6 5.9 Q7 7.3 8.4 5.9 L14 0" fill={look.bg} stroke={look.ring} strokeWidth={0.6} />
            <path d="M0.4 0 H13.6" stroke={look.bg} strokeWidth={1.2} />
          </svg>
        </TooltipPrimitive.Arrow>
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent };
