import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { addNotification } from "@/store/notifSlice";
import { openApp } from "@/store/phoneSlice";
import { setPhoneTab } from "@/store/callsSlice";
import { openContactEditorWith, setContactDetail } from "@/store/contactsSlice";
import { addGalleryItem, type GalleryItem } from "@/store/gallerySlice";
import {
  openTDrop,
  setTDropPrompt,
  type TDropPayload,
} from "@/store/tdropSlice";
import { startCall } from "@/lib/call";
import { uploadMedia as uploadToStorage } from "@/lib/mediaUpload";
import { APP_SCREENS } from "@/lib/appScreens";
import { getAppMeta } from "@/lib/apps";
import {
  asRecord,
  str,
  warnUnsupported,
} from "@/components/customApp/hostPickers";

export function notify(appId: string, raw: unknown) {
  const data = asRecord(raw);
  const title = str(data.title) ?? str(data.content);
  if (!title) return;
  const avatar = str(data.avatar) ?? str(data.thumbnail);
  store.dispatch(
    addNotification({
      app: appId,
      title,
      message: data.title ? str(data.content) : undefined,
      avatarUrl: avatar,
    }),
  );
}

export function createCall(raw: unknown) {
  const data = asRecord(raw);
  const number = str(data.number);
  if (!number) {
    if (data.company) warnUnsupported("createCall to a company");
    return;
  }
  startCall(number, data.videoCall === true).catch(() => {});
}

export function openContactModal(raw: unknown) {
  const digits = (str(raw) ?? "").replace(/\D/g, "");
  if (!digits) return;
  const contact = store
    .getState()
    .contacts.contacts.find((c) => c.number === digits);
  store.dispatch(setPhoneTab("contacts"));
  store.dispatch(
    contact
      ? setContactDetail(contact.id)
      : openContactEditorWith({ name: "", number: digits }),
  );
  store.dispatch(openApp("phone"));
}

export function getLocale(raw: unknown): string {
  const data = asRecord(raw);
  const path = str(data.path) ?? "";
  const text = store.getState().lang.dict[path] ?? path;
  const format = asRecord(data.format);
  return text.replace(
    /\{(\w+)\}/g,
    (match, key: string) => str(format[key]) ?? match,
  );
}

export function openAppFromCustom(raw: unknown) {
  const name = typeof raw === "string" ? raw : str(asRecord(raw).name);
  if (!name || !APP_SCREENS[name]) return;
  store.dispatch(openApp(name));
  fetchNui("appOpened", { app: name }).catch(() => {});
}

export function share(appId: string, raw: unknown) {
  const data = asRecord(raw);
  const payload = asRecord(data.data);
  const title = str(payload.title);
  if (data.type === "app" && title) {
    const image = str(payload.image);
    const app: TDropPayload = {
      kind: "app",
      app: appId,
      appName: getAppMeta(appId).label,
      title: title.slice(0, 80),
      image: image && /^https:\/\//.test(image) ? image : undefined,
      message: payload.message,
    };
    store.dispatch(store.getState().settings.tDropEnabled ? openTDrop(app) : setTDropPrompt(app));
    return;
  }
  const number = str(payload.number)?.replace(/\D/g, "");
  if (data.type !== "contact" || !number) {
    warnUnsupported(`setShareComponent type "${String(data.type)}"`);
    return;
  }
  const name =
    [str(payload.firstname), str(payload.lastname)].filter(Boolean).join(" ") ||
    number;
  const share: TDropPayload = { kind: "number", name, number };
  store.dispatch(
    store.getState().settings.tDropEnabled
      ? openTDrop(share)
      : setTDropPrompt(share),
  );
}

export async function uploadMedia(type: string, blob: Blob): Promise<string> {
  const kind = type === "Image" ? "image" : "video";
  const filename =
    type === "Image"
      ? "image.jpg"
      : type === "Audio"
        ? "audio.webm"
        : "video.webm";
  const url = await uploadToStorage(blob, filename, kind);
  if (!url) throw new Error("upload failed");
  return url;
}

export async function saveToGallery(
  url: unknown,
): Promise<GalleryItem | false> {
  const src = str(url);
  if (!src) return false;
  const video = /\.(webm|mp4|mov)(\?|#|$)/i.test(src);
  const item = await fetchNui<GalleryItem | null>(
    video ? "saveVideo" : "savePhoto",
    { url: src, orientation: "portrait" },
  );
  if (!item?.id) return false;
  store.dispatch(addGalleryItem(item));
  return item;
}
