import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch } from "@/app/hooks";
import { addGalleryItem, type GalleryItem } from "@/store/gallerySlice";
import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { galleryToast } from "@/components/apps/gallery/galleryToast";

const MAX_URL = 500;
const VIDEO_URL = /\.(webm|mp4|mov)(\?|#|$)/i;

type Orientation = NonNullable<GalleryItem["orientation"]>;

/** Loads the image to prove the link works and to keep its framing in the grid. */
function probeImage(url: string): Promise<Orientation | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
      resolve(ratio > 1.1 ? "landscape" : ratio < 0.9 ? "portrait" : "square");
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Adds a photo or video to the gallery from a link (https only, like the camera uploads). */
export default function AddFromUrlDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setUrl("");
    setError(null);
    onClose();
  };

  const add = async () => {
    const link = url.trim();
    if (busy) return;
    if (!/^https:\/\/\S+$/.test(link) || link.length > MAX_URL) return setError(lang("UI_GAL_URL_INVALID"));
    setBusy(true);
    const video = VIDEO_URL.test(link);
    const orientation = video ? "landscape" : await probeImage(link);
    if (!orientation) {
      setBusy(false);
      return setError(lang("UI_GAL_URL_UNREACHABLE"));
    }
    const mock: GalleryItem = { id: Date.now(), url: link, type: video ? "video" : "image", orientation, createdAt: Date.now(), albumId: null };
    const item = await fetchNui<GalleryItem | null>(video ? "saveVideo" : "savePhoto", { url: link, orientation }, { mockData: mock, mockDelay: 200 }).catch(() => null);
    setBusy(false);
    if (!item?.id) return setError(lang("UI_GAL_URL_FAILED"));
    dispatch(addGalleryItem(item));
    galleryToast("UI_GAL_ADDED");
    close();
  };

  return (
    <Dialog
      open={open}
      title={lang("UI_GAL_ADD_URL")}
      message={lang("UI_GAL_ADD_URL_HINT")}
      onClose={close}
      actions={[
        { label: lang("UI_CANCEL"), onPress: close },
        { label: lang("UI_GAL_ADD"), onPress: () => void add(), bold: true, disabled: busy || !url.trim() },
      ]}
    >
      <input
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          setError(null);
        }}
        onKeyDown={(e) => e.key === "Enter" && void add()}
        maxLength={MAX_URL}
        placeholder="https://"
        autoFocus
        className="w-full rounded-[calc(var(--u)*8)] px-[calc(var(--u)*10)] py-[calc(var(--u)*8)] text-[calc(var(--u)*13)] font-medium outline-none placeholder:opacity-40"
        style={{ background: t.bg, color: t.text }}
      />
      {error && <p className="pt-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] text-[#ff453a]">{error}</p>}
    </Dialog>
  );
}
