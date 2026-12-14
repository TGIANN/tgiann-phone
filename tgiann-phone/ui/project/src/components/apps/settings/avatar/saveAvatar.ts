import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { setProfile } from "@/store/settingsSlice";
import { openCameraForCapture } from "@/lib/cameraCapture";

export const AVATAR_URL_MAX = 255;

/** Store-bound so a camera shot can land after the Settings screen unmounted. */
export function saveAvatar(url: string) {
  const avatarUrl = url.trim().slice(0, AVATAR_URL_MAX);
  store.dispatch(setProfile({ avatarUrl }));
  fetchNui("updateSettings", { avatarUrl }).catch(() => {});
}

export function captureAvatar() {
  openCameraForCapture("settings", saveAvatar);
}

export function isHttpUrl(value: string) {
  return /^https?:\/\/\S+$/i.test(value.trim());
}

export function isUrlBlacklisted(value: string, blacklist: string[]) {
  const lower = value.trim().toLowerCase();
  return blacklist.some((entry) => entry && lower.includes(entry.toLowerCase()));
}
