export interface FindIntent {
  /** Person to show (a share notification). */
  number?: string;
  /** Incoming location request to answer. */
  request?: number;
}

let pending: FindIntent | null = null;
const listeners = new Set<() => void>();

/** Set by a Maps notification tap; the Find tab reads it once with `takeFindIntent`. */
export function setFindIntent(intent: FindIntent) {
  pending = intent;
  listeners.forEach((listener) => listener());
}

export function takeFindIntent(): FindIntent | null {
  const intent = pending;
  pending = null;
  return intent;
}

export function subscribeFindIntent(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
