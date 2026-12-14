import type { ReactNode } from "react";
import { useIdleReady } from "@/hooks/useIdleReady";

/** Mounts its children once the page is idle after its own mount: hidden-until-used parts stay out of the frame that shows it. */
export default function IdleMount({ children }: { children: ReactNode }) {
  return useIdleReady(false) ? children : null;
}
