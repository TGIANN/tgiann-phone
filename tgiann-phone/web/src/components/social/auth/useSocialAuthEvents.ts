import { useNuiEvent } from "fivem-nui-react";
import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { openApp, requestUnlock } from "@/store/phoneSlice";
import { selectLaunchableSet } from "@/store/appsSelectors";
import { APP_SCREENS } from "@/lib/appScreens";
import { openKiwitterReset } from "@/components/apps/kiwitter/kiwitterSignin";

/** How each social app opens its reset screen with the login and code of a reset mail. */
const RESET_OPENERS: Record<string, (login: string, code: string) => void> = {
  kiwitter: openKiwitterReset,
};

type ResetLink = { app?: string; login?: string; code?: string } | undefined;

/** Reset mail button: the app opens on its new password step with the login and code filled in. */
export function openSocialReset(data: ResetLink) {
  const app = data?.app;
  const opener = app ? RESET_OPENERS[app] : undefined;
  if (!app || !opener || typeof data.login !== "string" || !APP_SCREENS[app] || !selectLaunchableSet(store.getState()).has(app)) return;
  opener(data.login, typeof data.code === "string" ? data.code.replace(/\D/g, "").slice(0, 6) : "");
  store.dispatch(openApp(app));
  fetchNui("appOpened", { app }).catch(() => {});
  if (store.getState().phone.lockState !== "unlocked") store.dispatch(requestUnlock());
}

/** `socialOpenReset { app, login, code }` from the client when a reset mail's button is pressed. */
export function useSocialAuthEvents() {
  useNuiEvent<ResetLink>("socialOpenReset", openSocialReset);
}
