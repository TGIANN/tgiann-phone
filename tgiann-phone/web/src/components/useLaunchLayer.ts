import { useState } from "react";
import type { LaunchMotion, LaunchRole } from "@/components/launchMotion";

/** Stable ref callback attaching an element to its launch window's motion in `role` (the motion lives as long as the window). */
export function useLaunchLayer(motion: LaunchMotion, role: LaunchRole) {
  const [ref] = useState(
    () => (el: HTMLElement | null) =>
      el ? motion.attach(el, role) : undefined,
  );
  return ref;
}
