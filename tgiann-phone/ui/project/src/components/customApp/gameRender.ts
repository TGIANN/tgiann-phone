import store from "@/app/store";
import { createGameView, type GameView } from "@lib-shared/video/gameView";

const WATCH_MS = 500;
const RECORD_FPS = 30;

/** LB's GameRender API over the phone's game view; destroyed once its canvas leaves the page or the app stops being active. */
export class LbGameRender {
  quality = 1;
  xOffset = 0;
  yOffset = 0;
  recorder: MediaRecorder | undefined = undefined;
  recording = false;
  destroyed = false;
  paused = false;
  canvas: HTMLCanvasElement | null;
  gl: WebGLRenderingContext | null = null;
  program: WebGLProgram | null = null;
  viewport = { x: 0, y: 0, width: 0, height: 0 };
  canvasSize: { width: number; height: number };
  animationFrame: number | null = null;
  mainTexture: WebGLTexture | null = null;
  hasPrevFrame = false;
  prevTextures: WebGLTexture[] = [];
  prevBuffers: WebGLFramebuffer[] = [];
  private view: GameView | null;
  private watch: number;

  constructor(canvas: HTMLCanvasElement, appId: string) {
    this.canvas = canvas;
    this.canvasSize = { width: canvas.width, height: canvas.height };
    this.viewport = { x: 0, y: 0, width: canvas.width, height: canvas.height };
    this.view = createGameView(canvas);
    this.watch = window.setInterval(() => {
      if (!canvas.isConnected || store.getState().phone.activeApp !== appId)
        this.destroy(true);
    }, WATCH_MS);
  }

  pause() {
    this.paused = true;
    this.view?.setActive(false);
  }

  resume() {
    this.paused = false;
    this.view?.setActive(true);
  }

  resize(width: number, height: number) {
    this.canvasSize = { width, height };
    this.viewport = {
      x: 0,
      y: 0,
      width: width * this.quality,
      height: height * this.quality,
    };
    this.view?.setSize(width * this.quality, height * this.quality);
  }

  /** Sizes the canvas to the game resolution cropped to `ratio` (width / height). */
  resizeByAspect(ratio: number) {
    const gw = Math.max(1, window.innerWidth);
    const gh = Math.max(1, window.innerHeight);
    if (!(ratio > 0)) return;
    if (ratio > gw / gh) this.resize(gw, Math.round(gw / ratio));
    else this.resize(Math.round(gh * ratio), gh);
  }

  setQuality(quality: number) {
    if (!(quality > 0)) return;
    this.quality = quality;
    this.resize(this.canvasSize.width, this.canvasSize.height);
  }

  setXOffset(offset: number) {
    this.xOffset = offset;
  }

  setYOffset(offset: number) {
    this.yOffset = offset;
  }

  render() {
    this.view?.render();
  }

  takePhoto(): Promise<Blob> {
    const canvas = this.canvas;
    if (!canvas || this.destroyed)
      return Promise.reject(new Error("game render destroyed"));
    this.view?.render();
    const out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    out.getContext("2d")?.drawImage(canvas, 0, 0);
    return new Promise((resolve, reject) =>
      out.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("capture failed"))),
        "image/jpeg",
        0.92,
      ),
    );
  }

  startRecording(cb: (blob: Blob) => void): MediaRecorder | undefined {
    const canvas = this.canvas;
    if (!canvas || this.destroyed || this.recording) return undefined;
    const recorder = new MediaRecorder(canvas.captureStream(RECORD_FPS), {
      mimeType: "video/webm",
    });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      this.recording = false;
      this.recorder = undefined;
      cb(new Blob(chunks, { type: "video/webm" }));
    };
    recorder.start();
    this.recorder = recorder;
    this.recording = true;
    return recorder;
  }

  destroy(keepCanvas?: boolean) {
    if (this.destroyed) return;
    this.destroyed = true;
    window.clearInterval(this.watch);
    if (this.recorder?.state === "recording") this.recorder.stop();
    this.view?.destroy();
    this.view = null;
    if (!keepCanvas) this.canvas = null;
  }
}
