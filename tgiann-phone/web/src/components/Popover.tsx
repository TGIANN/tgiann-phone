import type { CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import { TgiGlass } from "@/components/glass/TgiGlass";

export type PopoverOrigin = "top left" | "top right" | "bottom left" | "bottom right" | "top center" | "bottom center";

interface PopoverProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Corner of the card that touches its anchor: the card grows out of it. */
  origin: PopoverOrigin;
  /** Positions the card (absolute offsets, e.g. "right-[..] top-[..]"). */
  className?: string;
  style?: CSSProperties;
  /** Tailwind z class for the whole layer. */
  zClass?: string;
  /** Scrim darkness (0-1); menus use none. */
  scrim?: number;
  /** The card carries backdrop blur: transform-only pop so the blur stays live. */
  glass?: boolean;
  /** TGI Glass blur of the card in u (with `glass`). */
  glassBlur?: number;
}

/**
 * menu / popover shell: a transparent (or dimmed) backdrop that closes on
 * tap, and a card that pops out of its anchor corner. The caller styles and
 * fills the card.
 */
export default function Popover({ open, onClose, children, origin, className, style, zClass = "z-30", scrim = 0, glass = false, glassBlur }: PopoverProps) {
  const anim = useAnim();

  return (
    <AnimatePresence>
      {open && (
        <div key="popover" className={cn("absolute inset-0", zClass)}>
          {/* Backdrop is a sibling of the card: an animated ancestor opacity stalls backdrop blur inside the card */}
          <motion.button {...anim.scrim} className="absolute inset-0 cursor-default" style={{ background: scrim > 0 ? `rgba(0,0,0,${scrim})` : undefined }} onClick={onClose} />
          <TgiGlass
            as={motion.div}
            blur={glassBlur}
            rim={glass}
            enabled={glass && glassBlur !== undefined}
            {...(glass ? anim.menuPopGlass : anim.menuPop)}
            className={cn("absolute", className)}
            style={{ ...style, transformOrigin: origin }}
          >
            {children}
          </TgiGlass>
        </div>
      )}
    </AnimatePresence>
  );
}
