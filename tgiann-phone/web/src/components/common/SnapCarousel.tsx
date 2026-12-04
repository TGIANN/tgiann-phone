import { useState, type MouseEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useSnapCarousel } from "@/hooks/useSnapCarousel";
import { useCarouselInput } from "@/hooks/useCarouselInput";
import { cn } from "@/lib/utils";

interface SnapCarouselProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** Width (and layout) of one slide; the next one peeks in past it. */
  slideClassName: string;
  label?: string;
  /** Slide shown first. */
  initialIndex?: number;
  /** The slide in view changed (dots, per-slide actions). */
  onIndexChange?: (index: number) => void;
}

/** Distance between the first two slides, or the viewport for a single one. */
function measureSlides(viewport: HTMLElement): number {
  const slides = viewport.firstElementChild?.children;
  const first = slides?.[0] as HTMLElement | undefined;
  const second = slides?.[1] as HTMLElement | undefined;
  if (first && second) return second.offsetLeft - first.offsetLeft;
  return first?.offsetWidth ?? viewport.clientWidth;
}

/** Full-bleed paging strip that feels like the Bank card carousel: drag, flick, wheel and arrow keys turn one slide at a time. */
export default function SnapCarousel<T>({ items, getKey, renderItem, slideClassName, label, initialIndex = 0, onIndexChange }: SnapCarouselProps<T>) {
  const anim = useAnim();
  const [selected, setSelected] = useState(initialIndex);
  const count = items.length;
  const index = Math.min(selected, Math.max(0, count - 1));
  const { viewport, x, dragged, panHandlers, go } = useSnapCarousel<HTMLDivElement>({ count, index, onIndexChange: (next) => {
      setSelected(next);
      onIndexChange?.(next);
    }, transition: anim.bankSnap.transition, measure: measureSlides });
  const onKeyDown = useCarouselInput(viewport, index, count, go);

  const swallowDragClick = (e: MouseEvent) => {
    if (!dragged.current) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      ref={viewport}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="-mx-[calc(var(--u)*16)] overflow-hidden outline-none"
    >
      <motion.div className="flex gap-[calc(var(--u)*8)] px-[calc(var(--u)*16)]" style={{ x, touchAction: "pan-y" }} onClickCapture={swallowDragClick} {...panHandlers}>
        {items.map((item) => (
          <div key={getKey(item)} className={cn("shrink-0", slideClassName)}>
            {renderItem(item)}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
