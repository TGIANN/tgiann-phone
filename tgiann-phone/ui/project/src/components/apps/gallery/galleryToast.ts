import store from "@/app/store";
import { addNotification } from "@/store/notifSlice";
import { getAppMeta } from "@/lib/apps";

/** Short confirmation banner of the Gallery app (sent, copied, wallpaper set). */
export function galleryToast(key: string) {
  const dict = store.getState().lang.dict;
  store.dispatch(addNotification({ app: "gallery", title: getAppMeta("gallery").label, message: dict[key] ?? key }));
}
