import { createContext, useContext, useEffect } from "react";

/** Registers one hold on the launch splash and returns its release. */
export type LaunchHold = () => () => void;

export const LaunchHoldContext = createContext<LaunchHold | null>(null);

/** Keeps the launch splash (app logo) up while `active`, e.g. during an app's first data load. No-op outside a launch window. */
export function useLaunchHold(active: boolean) {
  const hold = useContext(LaunchHoldContext);
  useEffect(() => (active && hold ? hold() : undefined), [active, hold]);
}
