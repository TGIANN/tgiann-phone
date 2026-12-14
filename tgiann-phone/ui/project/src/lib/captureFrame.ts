export type CaptureMode = "portrait" | "landscape" | "square";

/** Crops a photo out of the live game canvas according to the capture mode:
 *  portrait = phone-screen slice (390:844), square = centered square,
 *  landscape = the full frame. */
export function captureFrame(canvas: HTMLCanvasElement, mode: CaptureMode): Promise<Blob | null> {
  const W = canvas.width;
  const H = canvas.height;
  if (!W || !H) return Promise.resolve(null);

  let sw = W;
  let sh = H;
  if (mode === "portrait") {
    sh = H;
    sw = Math.min(W, Math.round((H * 390) / 844));
  } else if (mode === "square") {
    const side = Math.min(W, H);
    sw = side;
    sh = side;
  }
  const sx = Math.round((W - sw) / 2);
  const sy = Math.round((H - sh) / 2);

  const out = document.createElement("canvas");
  out.width = sw;
  out.height = sh;
  const ctx = out.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);

  return new Promise((resolve) => out.toBlob((blob) => resolve(blob), "image/jpeg", 0.92));
}
