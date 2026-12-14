import { createContext } from "react";
import type { LaunchSlot } from "@/components/customApp/hostStore";

/** Launch window an app screen renders in (custom app iframes attach to its motion). */
export const LaunchWindowContext = createContext<LaunchSlot | null>(null);
