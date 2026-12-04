import { useSyncExternalStore } from "react";
import store from "@/app/store";
import { authFlows } from "@/components/social/auth/authFlowStore";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";

export type KiwitterSigninView = "home" | "mail" | "login" | "create" | "reset";

interface KiwitterSigninState {
  view: KiwitterSigninView;
  /** Prefill of the login and reset forms. */
  login: string;
}

let state: KiwitterSigninState = { view: "home", login: "" };
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Signed-out screen stack; outside React so a trip to Mail for a code comes back to the same screen. */
export const kiwitterSignin = {
  show: (view: KiwitterSigninView, login?: string) => {
    state = { view, login: login ?? state.login };
    listeners.forEach((l) => l());
  },
};

export function useKiwitterSignin(): KiwitterSigninState {
  return useSyncExternalStore(subscribe, () => state);
}

/** Reset mail button: the pending reset carries the login and code; signed out it opens as a sign-in screen, signed in as a pushed screen. */
export function openKiwitterReset(login: string, code: string) {
  authFlows.set("kiwitter", "reset", {
    target: login,
    masked: undefined,
    resendAt: Date.now(),
    code,
    link: Date.now(),
  });
  kiwitterSignin.show("reset", login);
  const kiwitter = store.getState().social.apps.kiwitter;
  const loaded = kiwitter?.loaded === true;
  if (loaded && (!kiwitter.profile || kiwitter.signedOut || kiwitter.banned))
    return;
  const stack = kiwitterNav.get().stack;
  if (stack[stack.length - 1]?.kind === "reset") return;
  kiwitterNav.openLink({ kind: "reset" }, loaded);
}
