import { fetchNui } from "@/lib/nui";

/** 0..1 while the size of the transfer is known, null for an indeterminate wait. */
export type UploadProgress = (progress: number | null) => void;
const CHUNK_SIZE = 512 * 1024;

/** Mirrors upload failures into the F8 console via Lua. */
function logUpload(msg: string) {
  fetchNui("camLog", { msg }).catch(() => {});
}

function blobToBase64(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      resolve(result.split(",")[1] ?? null);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

/** Streamed to the Lua client in chunks, the server stores it with tgiann-media-lib.
 *  Discord's edge intermittently rejects NUI-origin uploads (code 40333). */
async function uploadViaServer(blob: Blob, filename: string, kind: "image" | "video", onProgress?: UploadProgress): Promise<string | null> {
  const base64 = await blobToBase64(blob);
  if (!base64) {
    logUpload("upload failed: could not read the captured file");
    return null;
  }
  for (let i = 0; i < base64.length; i += CHUNK_SIZE) {
    await fetchNui("serverUploadChunk", { data: base64.slice(i, i + CHUNK_SIZE) });
    onProgress?.(Math.min(0.95, (i + CHUNK_SIZE) / base64.length));
  }
  const res = await fetchNui<{ url?: string } | null>("serverUploadFinish", { kind, filename });
  if (!res?.url) {
    logUpload("upload failed: server-side upload returned no url (see server console)");
    return null;
  }
  return res.url;
}

/** Uploads a captured file through the server (tgiann-media-lib storage of tgiann-phone), returns the hosted url. */
export function uploadMedia(blob: Blob, filename: string, kind: "image" | "video", onProgress?: UploadProgress): Promise<string | null> {
  return uploadViaServer(blob, filename, kind, onProgress);
}
