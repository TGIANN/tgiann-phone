import { useSyncExternalStore } from "react";

/** Petto pet that lives in the TGI Pulse (tgiann-phone-apps, client export SetPulsePetto). */
export interface PulsePetto {
  name: string;
  genome: string;
  stage: "baby" | "child" | "teen" | "adult";
  form: "plain" | "sweet" | "star" | "grumpy";
  accessories: string[];
  moods: string[];
  walking: boolean;
  steps: number;
}

let current: PulsePetto | null = null;
const listeners = new Set<() => void>();

export function setPulsePetto(value: PulsePetto | null) {
  current = value;
  listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export function usePulsePetto() {
  return useSyncExternalStore(subscribe, () => current);
}
