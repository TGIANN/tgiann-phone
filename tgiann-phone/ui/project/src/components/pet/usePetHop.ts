import { useEffect, type RefObject } from "react";
import type { PetPose } from "@/components/pet/usePetBrain";

/** Jumps the pet over the camera hole on the brain's hop leg: one WAAPI arc on `hop` (compositor transform) as long as the leg. */
export function usePetHop(pose: PetPose, height: number, hop: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = hop.current;
    if (!el || !pose.hop || pose.move <= 0) return;
    const up = `translateY(calc(var(--u) * ${-height}))`;
    const jump = el.animate(
      [
        { transform: "translateY(0)", easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" },
        { transform: up, offset: 0.5, easing: "cubic-bezier(0.6, 0, 0.8, 0.4)" },
        { transform: "translateY(0)" },
      ],
      { duration: pose.move * 1000 },
    );
    return () => jump.cancel();
  }, [pose, height, hop]);
}
