import { useSyncExternalStore } from "react";
import type { SocialCodePurpose } from "@/types/social";

export type AuthFlowKind = SocialCodePurpose;

/** A code on its way: kept outside React so it survives the app unmounting while Mail is open. */
export interface AuthFlow {
  /** Full address (signup, e-mail change) or the typed login (reset). */
  target: string;
  /** Shown address; null = nothing was sent (reset), undefined = opened from the mail. */
  masked: string | null | undefined;
  /** Epoch ms when another code may be asked for. */
  resendAt: number;
  /** Prefilled from the reset mail's button. */
  code?: string;
  /** Bumped by every reset mail button press: the screen restarts with its code. */
  link?: number;
}

let flows: Record<string, AuthFlow> = {};
const listeners = new Set<() => void>();

const keyOf = (app: string, kind: AuthFlowKind) => `${app}:${kind}`;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const authFlows = {
  get: (app: string, kind: AuthFlowKind): AuthFlow | undefined => flows[keyOf(app, kind)],
  set: (app: string, kind: AuthFlowKind, flow: AuthFlow | null) => {
    const next = { ...flows };
    if (flow) next[keyOf(app, kind)] = flow;
    else delete next[keyOf(app, kind)];
    flows = next;
    listeners.forEach((l) => l());
  },
};

export function useAuthFlow(app: string, kind: AuthFlowKind): AuthFlow | undefined {
  return useSyncExternalStore(subscribe, () => flows[keyOf(app, kind)]);
}
