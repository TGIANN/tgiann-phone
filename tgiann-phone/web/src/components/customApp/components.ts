import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { closeEmojiPicker, openEmojiPicker } from "@/lib/emojiPicker";
import { openCameraForCapture, type CaptureKinds } from "@/lib/cameraCapture";
import type { MediaPickKind } from "@/components/MediaPickerSheet";
import { setFullscreenItem, setFullscreenItems } from "@/store/gallerySlice";
import { setIndicatorHidden } from "@/components/customApp/hostStore";
import { selectLbSettings } from "@/components/customApp/lbSettings";
import { LbGameRender } from "@/components/customApp/gameRender";
import { GameMap } from "@/lib/maps/gameMap";
import { getVoicePlayerState, subscribeVoicePlayer, toggleVoice } from "@/lib/voicePlayer";
import { setFrameKeepAlive } from "@/components/customApp/frameKeepAlive";
import {
  createCall,
  getLocale,
  notify,
  openContactModal,
  saveToGallery,
  share,
  uploadMedia,
} from "@/components/customApp/hostActions";
import {
  pickColor,
  pickChatCard,
  pickContact,
  pickGallery,
  recordVoiceMessage,
  runButton,
  showContextMenu,
  showPopUp,
  warnUnsupported,
  type LbMenuData,
} from "@/components/customApp/hostPickers";

type AnyRecord = Record<string, unknown>;
type Callback<T> = (value: T) => void;

const asRecord = (v: unknown): AnyRecord =>
  typeof v === "object" && v !== null ? (v as AnyRecord) : {};
const call = <T>(fn: unknown, value?: T) => {
  if (typeof fn === "function") (fn as Callback<T | undefined>)(value);
};
/** LB gallery flags: photos unless `includeImages` is false, videos only when `includeVideos` is true. */
const galleryKind = (data: AnyRecord): MediaPickKind => {
  const images = data.includeImages !== false;
  const videos = data.includeVideos === true;
  return images && videos ? "both" : videos ? "video" : "image";
};
/** LB camera options: `permissions.takePhoto` / `takeVideo` (allowed unless false), `default.type` "Video" starts on video. */
const cameraKinds = (data: AnyRecord): CaptureKinds => {
  const permissions = asRecord(data.permissions);
  return {
    photo: permissions.takePhoto !== false,
    video: permissions.takeVideo !== false,
    startVideo: asRecord(data.default).type === "Video",
  };
};
/** A promise that never settles: LB leaves the legacy callback unanswered when nothing is picked. */
const never = <T>() => new Promise<T>(() => {});

async function showComponent(appId: string, raw: unknown): Promise<unknown> {
  const data = asRecord(raw);
  switch (data.component) {
    case "gallery": {
      const picked = await pickGallery(
        data.multiSelect === true,
        galleryKind(data),
      );
      if (!picked?.length) return never();
      return data.multiSelect === true ? picked : picked[0];
    }
    case "emoji":
      return new Promise((resolve) =>
        openEmojiPicker((emoji) => {
          closeEmojiPicker();
          resolve(emoji);
        }),
      );
    case "camera":
      return new Promise((resolve) =>
        openCameraForCapture(appId, resolve, cameraKinds(data)),
      );
    case "colorpicker":
      return pickColor(
        typeof data.defaultColor === "string" ? data.defaultColor : "#ffffff",
      );
    case "contactselector": {
      const contact = await pickContact(
        asRecord(data.options).allowPhoneNumber === true,
      );
      return contact ?? never();
    }
    default:
      warnUnsupported(`ShowComponent "${String(data.component)}"`);
      return never();
  }
}

/** components.fetchPhone: the phone-side endpoints LB's iframe helpers call. */
export function fetchPhone(
  appId: string,
  event: string,
  data?: unknown,
): Promise<unknown> {
  switch (event) {
    case "SetPopUp":
      return showPopUp(appId, data as LbMenuData);
    case "SetContextMenu":
      return showContextMenu(data as LbMenuData);
    case "SetContactModal":
      openContactModal(data);
      return Promise.resolve(true);
    case "ShowComponent":
      return showComponent(appId, data);
    case "GetSettings":
      return Promise.resolve(selectLbSettings(store.getState()));
    case "GetLocale":
      return Promise.resolve(getLocale(data));
    case "SendNotification":
      notify(appId, data);
      return Promise.resolve(true);
    case "toggleInput":
      return fetchNui("inputFocus", { focused: data === true }).catch(
        () => undefined,
      );
    case "CreateCall":
      createCall(data);
      return Promise.resolve(true);
    default:
      return Promise.resolve(undefined);
  }
}

/** The `components` object an app reads from globalThis.components: real functions of this window, app callbacks called directly. */
export function createComponents(appId: string) {
  return {
    createGameRender: (canvas: HTMLCanvasElement) =>
      new LbGameRender(canvas, appId),
    uploadMedia,
    saveToGallery: (url: unknown) => saveToGallery(url),
    fetchPhone: (event: string, data?: unknown) =>
      fetchPhone(appId, event, data),
    setColorPicker: (raw: unknown) => {
      const data = asRecord(raw);
      const live = data.customApp !== true;
      pickColor(
        typeof data.defaultColor === "string" ? data.defaultColor : "#ffffff",
        live ? (color) => call(data.onSelect, color) : undefined,
      ).then((color) => {
        if (!live) call(data.onSelect, color);
        call(data.onClose, color);
      });
    },
    setPopUp: (raw: unknown) => {
      const data = raw as LbMenuData;
      showPopUp(appId, data).then((index) => runButton(data?.buttons, index));
    },
    setContextMenu: (raw: unknown) => {
      const data = raw as LbMenuData;
      showContextMenu(data).then((index) => runButton(data?.buttons, index));
    },
    setCameraComponent: (raw: unknown) => {
      const data = asRecord(raw);
      openCameraForCapture(
        appId,
        (url) => call(data.onTake, url),
        cameraKinds(data),
      );
    },
    setMusicSelector: () => warnUnsupported("setMusicSelector"),
    setContactSelector: (raw: unknown) => {
      const data = asRecord(raw);
      pickContact(asRecord(data.options).allowPhoneNumber === true).then(
        (contact) => {
          if (contact) call(data.onSelect, contact);
        },
      );
    },
    setEmojiPickerVisible: (raw: unknown) => {
      const data = asRecord(raw);
      if (!raw || typeof data.onSelect !== "function") {
        closeEmojiPicker();
        return;
      }
      // tgiann extension: onMedia adds the TGI Avatar / GIF / sticker tabs (a card the app sends)
      const onMedia = typeof data.onMedia === "function" ? data.onMedia : null;
      const tab = data.tab === "gif" || data.tab === "sticker" || data.tab === "tgiAvatar" ? data.tab : undefined;
      openEmojiPicker((emoji) => call(data.onSelect, { emoji, names: [], activeSkinTone: undefined }), {
        onMedia: onMedia ? (kind, url) => call(onMedia, { kind, url }) : undefined,
        tab,
      });
    },
    setShareComponent: (raw: unknown) => share(appId, raw),
    // tgiann extensions for chat apps: message cards from the phone's own pickers
    pickChatCard: (raw: unknown) => {
      const data = asRecord(raw);
      const kind = data.kind === "note" || data.kind === "voice" || data.kind === "location" ? data.kind : null;
      if (!kind) return;
      pickChatCard(kind).then((card) => call(card ? data.onSelect : data.onCancel, card ?? undefined));
    },
    recordVoiceMessage: (raw: unknown) => {
      const data = asRecord(raw);
      recordVoiceMessage().then((card) => call(card ? data.onSelect : data.onCancel, card ?? undefined));
    },
    // A live stream hosted or watched in the page: putting the phone away keeps the page (and the stream) running
    setKeepAlive: (on: unknown) => setFrameKeepAlive(appId, on === true),
    // Voice cards play through the phone's player: the files are tgiann-voice-lib captures (BCV2), which only the
    // phone decodes, and server-kept ones come over the game network, not HTTP. Tapping the playing clip pauses it.
    toggleVoice: (raw: unknown) => {
      const data = asRecord(raw);
      if (typeof data.url !== "string" || data.url === "") return;
      const key = typeof data.key === "string" && data.key ? data.key : data.url;
      void toggleVoice(`app:${appId}:${key}`, data.url, typeof data.durationMs === "number" ? data.durationMs : 0);
    },
    /** Reports the player's state (key: the app's own key while one of its clips is loaded, else null); returns the unsubscribe. */
    watchVoice: (fn: unknown) => {
      if (typeof fn !== "function") return () => {};
      const prefix = `app:${appId}:`;
      let unsubscribe = () => {};
      const send = () => {
        const s = getVoicePlayerState();
        const own = s.key?.startsWith(prefix) ? s.key.slice(prefix.length) : null;
        try {
          (fn as Callback<unknown>)({ key: own, status: own ? s.status : "idle", positionMs: own ? s.positionMs : 0, durationMs: own ? s.durationMs : 0 });
        } catch {
          // the app's frame is gone
          unsubscribe();
        }
      };
      unsubscribe = subscribeVoicePlayer(send);
      send();
      return unsubscribe;
    },
    setGifPickerVisible: (raw: unknown) => {
      const data = asRecord(raw);
      if (!raw || typeof data.onSelect !== "function") {
        closeEmojiPicker();
        return;
      }
      openEmojiPicker(null, { onMedia: (_kind, url) => call(data.onSelect, url), tab: "gif" });
    },
    setGallery: (raw: unknown) => {
      const data = asRecord(raw);
      const multi = data.multiSelect === true;
      pickGallery(multi, galleryKind(data)).then((picked) => {
        if (!picked?.length) call(data.onCancel);
        else call(data.onSelect, multi ? picked : picked[0]);
      });
    },
    setFullscreenImage: (url: unknown) => {
      store.dispatch(
        setFullscreenItem(
          typeof url === "string" && url
            ? { id: -1, url, type: "image", createdAt: Date.now() }
            : null,
        ),
      );
    },
    /** tgiann-phone extension: the phone's own full-screen viewer over a set of photos and videos, starting at `index`. */
    setFullscreenMedia: (data: unknown) => {
      const record = asRecord(data);
      const items = (Array.isArray(record.items) ? record.items : [])
        .map(asRecord)
        .filter((item) => typeof item.url === "string" && item.url !== "")
        .map((item, i) => ({
          id: -(i + 1),
          url: item.url as string,
          type: item.type === "video" ? ("video" as const) : ("image" as const),
          createdAt: Date.now(),
        }));
      if (items.length === 0) return;
      store.dispatch(
        setFullscreenItems({
          items,
          index: typeof record.index === "number" ? record.index : 0,
        }),
      );
    },
    setHomeIndicatorVisible: (visible: unknown) =>
      setIndicatorHidden(appId, visible === false),
    GameMap,
  };
}
