import { useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Px per second the text slides while hovered. */
const SPEED = 40;
const PAUSE = 0.8;

/** One line that ends in "…" when too long; hovering the parent with `group` slides it back and forth to read. */
export function MarqueeText({ text, className, hovered }: { text: string; className?: string; hovered: boolean }) {
  const box = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      if (box.current && inner.current) setOverflow(Math.max(0, inner.current.scrollWidth - box.current.clientWidth));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (box.current) observer.observe(box.current);
    return () => observer.disconnect();
  }, [text]);

  const sliding = hovered && overflow > 1;
  const duration = overflow / SPEED;
  return (
    <span ref={box} className={cn("block min-w-0 overflow-hidden whitespace-nowrap", className)}>
      <motion.span
        ref={inner}
        className={cn("inline-block", !sliding && "max-w-full overflow-hidden text-ellipsis align-top")}
        animate={
          sliding
            ? { transform: ["translateX(0px)", `translateX(${-overflow}px)`, `translateX(${-overflow}px)`, "translateX(0px)"] }
            : { transform: "translateX(0px)" }
        }
        transition={
          sliding
            ? { duration: duration * 2 + PAUSE * 2, times: [0, 0.45, 0.55, 1], repeat: Infinity, repeatDelay: PAUSE, ease: "easeInOut" }
            : { duration: 0.2 }
        }
      >
        {text}
      </motion.span>
    </span>
  );
}
