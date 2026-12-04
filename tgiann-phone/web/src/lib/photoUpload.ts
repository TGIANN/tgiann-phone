import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import type { RootState } from "@/app/store";
import { addGalleryItem, type GalleryItem } from "@/store/gallerySlice";
import { finishActivity, removeActivity, setActivityProgress, startActivity } from "@/store/pulseActivitySlice";
import { uploadMedia } from "@/lib/mediaUpload";
import { MOCK_SAVE_VIDEO } from "@/dev/mockNui";

/** How long the finished state stays on the pulse before it collapses. */
const SETTLE_MS = 1800;

/** True while a photo or video is still on its way to storage — the shutter waits for it. */
export const selectMediaUploading = (s: RootState) => s.pulseActivity.items.some((a) => a.status === "active");

type Orientation = GalleryItem["orientation"];

/** Uploads a captured file and files it in the gallery. Runs to completion even
 *  when the camera screen closes; the TGI Pulse shows the progress meanwhile. */
async function uploadCaptured(kind: "photo" | "video", blob: Blob, orientation: Orientation): Promise<GalleryItem | null> {
  const action = store.dispatch(startActivity(kind, "camera"));
  const id = action.payload.id;
  let item: GalleryItem | null = null;
  try {
    const url = await uploadMedia(blob, kind === "photo" ? "photo.jpg" : "video.webm", kind === "photo" ? "image" : "video", (progress) =>
      store.dispatch(setActivityProgress({ id, progress }))
    );
    if (url) {
      item =
        kind === "photo"
          ? await fetchNui<GalleryItem | null>("savePhoto", { url, orientation })
          : await fetchNui<GalleryItem | null>("saveVideo", { url, orientation }, { mockData: MOCK_SAVE_VIDEO, mockDelay: 200 });
    }
  } finally {
    store.dispatch(finishActivity({ id, status: item?.id ? "done" : "failed" }));
    window.setTimeout(() => store.dispatch(removeActivity(id)), SETTLE_MS);
  }
  if (item?.id) store.dispatch(addGalleryItem(item));
  return item;
}

export const uploadPhoto = (blob: Blob, orientation: Orientation) => uploadCaptured("photo", blob, orientation);
export const uploadVideo = (blob: Blob, orientation: Orientation) => uploadCaptured("video", blob, orientation);
