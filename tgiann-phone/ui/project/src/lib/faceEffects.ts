import { useSyncExternalStore } from "react";
import type { FaceLandmarker as FaceLandmarkerType, ImageSegmenter as ImageSegmenterType, NormalizedLandmark } from "@mediapipe/tasks-vision";
import store from "@/app/store";
import { fetchNui } from "@/lib/nui";

/* Video call effects, all on-device (MediaPipe wasm + models shipped under
   ui/build/mediapipe, nothing leaves the machine). Three slots combine:
   - face: a sticker anchored to the face (Face Landmarker, 478 points)
   - ambient: particles floating through the picture (balloons, snow...)
   - background: what replaces the world behind the player (Selfie Segmenter)
   Trackers load on first use and run at config videoCalls.effects.fps; the
   frame itself is composited every frame from the last known face / mask. */

/* ---- Catalog ---- */

export type FaceEffectId =
  | "glasses" | "hat" | "mustache" | "ears" | "crown" | "nose"
  | "tophat" | "cap" | "grad" | "sunhat" | "helmet" | "shades" | "specs" | "goggles" | "mask" | "pignose" | "unicorn";
export type AmbientEffectId = "balloons" | "hearts" | "confetti" | "snow" | "bubbles" | "sparkles" | "money" | "fire" | "leaves";
export type BackgroundEffectId = "blur" | "dark" | "mono" | "ocean" | "sunset" | "forest";

export interface EffectItem<T extends string> {
  id: T;
  langKey: string;
  /** Emoji shown on the picker button. */
  emoji: string;
}

interface EmojiSticker {
  emoji: string;
  anchor: "top" | "eyes" | "nose" | "mouth";
  /** Glyph size relative to the face width. */
  scale: number;
  /** Vertical nudge relative to the face width (+ = down). */
  dy: number;
}

const STICKERS: Partial<Record<FaceEffectId, EmojiSticker>> = {
  tophat: { emoji: "🎩", anchor: "top", scale: 1.15, dy: -0.55 },
  cap: { emoji: "🧢", anchor: "top", scale: 1.2, dy: -0.4 },
  grad: { emoji: "🎓", anchor: "top", scale: 1.25, dy: -0.45 },
  sunhat: { emoji: "👒", anchor: "top", scale: 1.5, dy: -0.4 },
  helmet: { emoji: "🪖", anchor: "top", scale: 1.3, dy: -0.35 },
  shades: { emoji: "🕶️", anchor: "eyes", scale: 1.25, dy: 0 },
  specs: { emoji: "👓", anchor: "eyes", scale: 1.25, dy: 0 },
  goggles: { emoji: "🥽", anchor: "eyes", scale: 1.3, dy: 0 },
  mask: { emoji: "🎭", anchor: "eyes", scale: 1.5, dy: 0.15 },
  pignose: { emoji: "🐽", anchor: "nose", scale: 0.42, dy: 0 },
  unicorn: { emoji: "🦄", anchor: "top", scale: 0.9, dy: -0.6 },
};

export const FACE_EFFECTS: EffectItem<FaceEffectId>[] = [
  { id: "glasses", langKey: "UI_CALL_FX_GLASSES", emoji: "😎" },
  { id: "hat", langKey: "UI_CALL_FX_HAT", emoji: "🥳" },
  { id: "mustache", langKey: "UI_CALL_FX_MUSTACHE", emoji: "🥸" },
  { id: "ears", langKey: "UI_CALL_FX_EARS", emoji: "🐱" },
  { id: "crown", langKey: "UI_CALL_FX_CROWN", emoji: "👑" },
  { id: "nose", langKey: "UI_CALL_FX_NOSE", emoji: "🤡" },
  { id: "tophat", langKey: "UI_CALL_FX_TOPHAT", emoji: "🎩" },
  { id: "cap", langKey: "UI_CALL_FX_CAP", emoji: "🧢" },
  { id: "grad", langKey: "UI_CALL_FX_GRAD", emoji: "🎓" },
  { id: "sunhat", langKey: "UI_CALL_FX_SUNHAT", emoji: "👒" },
  { id: "helmet", langKey: "UI_CALL_FX_HELMET", emoji: "🪖" },
  { id: "shades", langKey: "UI_CALL_FX_SHADES", emoji: "🕶️" },
  { id: "specs", langKey: "UI_CALL_FX_SPECS", emoji: "👓" },
  { id: "goggles", langKey: "UI_CALL_FX_GOGGLES", emoji: "🥽" },
  { id: "mask", langKey: "UI_CALL_FX_MASK", emoji: "🎭" },
  { id: "pignose", langKey: "UI_CALL_FX_PIGNOSE", emoji: "🐽" },
  { id: "unicorn", langKey: "UI_CALL_FX_UNICORN", emoji: "🦄" },
];

interface ParticlePreset {
  glyphs: string[];
  count: number;
  /** Normalized units per second, + = down. */
  vy: number;
  /** Side-to-side sway amplitude (normalized). */
  sway: number;
  /** Glyph size range relative to the frame height. */
  size: [number, number];
  spin: boolean;
}

const PARTICLES: Record<AmbientEffectId, ParticlePreset> = {
  balloons: { glyphs: ["🎈"], count: 10, vy: -0.12, sway: 0.03, size: [0.1, 0.18], spin: false },
  hearts: { glyphs: ["❤️", "💖", "💗"], count: 14, vy: -0.16, sway: 0.04, size: [0.06, 0.12], spin: false },
  confetti: { glyphs: [], count: 60, vy: 0.22, sway: 0.05, size: [0.012, 0.024], spin: true },
  snow: { glyphs: ["❄️", "•"], count: 40, vy: 0.08, sway: 0.03, size: [0.02, 0.05], spin: true },
  bubbles: { glyphs: ["🫧", "○"], count: 18, vy: -0.1, sway: 0.05, size: [0.04, 0.1], spin: false },
  sparkles: { glyphs: ["✨", "⭐", "🌟"], count: 20, vy: -0.05, sway: 0.02, size: [0.04, 0.09], spin: true },
  money: { glyphs: ["💸", "💵"], count: 16, vy: 0.14, sway: 0.06, size: [0.06, 0.11], spin: true },
  fire: { glyphs: ["🔥"], count: 18, vy: -0.25, sway: 0.03, size: [0.05, 0.12], spin: false },
  leaves: { glyphs: ["🍂", "🍁"], count: 18, vy: 0.1, sway: 0.08, size: [0.05, 0.09], spin: true },
};

export const AMBIENT_EFFECTS: EffectItem<AmbientEffectId>[] = [
  { id: "balloons", langKey: "UI_CALL_FX_BALLOONS", emoji: "🎈" },
  { id: "hearts", langKey: "UI_CALL_FX_HEARTS", emoji: "❤️" },
  { id: "confetti", langKey: "UI_CALL_FX_CONFETTI", emoji: "🎉" },
  { id: "snow", langKey: "UI_CALL_FX_SNOW", emoji: "❄️" },
  { id: "bubbles", langKey: "UI_CALL_FX_BUBBLES", emoji: "🫧" },
  { id: "sparkles", langKey: "UI_CALL_FX_SPARKLES", emoji: "✨" },
  { id: "money", langKey: "UI_CALL_FX_MONEY", emoji: "💸" },
  { id: "fire", langKey: "UI_CALL_FX_FIRE", emoji: "🔥" },
  { id: "leaves", langKey: "UI_CALL_FX_LEAVES", emoji: "🍂" },
];

export const BACKGROUND_EFFECTS: EffectItem<BackgroundEffectId>[] = [
  { id: "blur", langKey: "UI_CALL_FX_BG_BLUR", emoji: "🌫️" },
  { id: "dark", langKey: "UI_CALL_FX_BG_DARK", emoji: "🌑" },
  { id: "mono", langKey: "UI_CALL_FX_BG_MONO", emoji: "🎞️" },
  { id: "ocean", langKey: "UI_CALL_FX_BG_OCEAN", emoji: "🌊" },
  { id: "sunset", langKey: "UI_CALL_FX_BG_SUNSET", emoji: "🌅" },
  { id: "forest", langKey: "UI_CALL_FX_BG_FOREST", emoji: "🌲" },
];

const GRADIENTS: Partial<Record<BackgroundEffectId, [string, string]>> = {
  ocean: ["#0f4c81", "#5fb3e6"],
  sunset: ["#ff6a3d", "#ffc371"],
  forest: ["#0b3d2e", "#5cab7d"],
};

/* ---- State ---- */

export type EffectsStatus = "idle" | "loading" | "ready" | "failed";

export interface EffectsState {
  face: FaceEffectId | null;
  ambient: AmbientEffectId | null;
  background: BackgroundEffectId | null;
  faceStatus: EffectsStatus;
  segmentStatus: EffectsStatus;
}

let state: EffectsState = { face: null, ambient: null, background: null, faceStatus: "idle", segmentStatus: "idle" };
const listeners = new Set<() => void>();

function emit(next: Partial<EffectsState>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export function useFaceEffects(): EffectsState {
  return useSyncExternalStore(subscribe, () => state);
}

/** Anything selected: the compositor has work to do. */
export function effectsActive() {
  return state.face !== null || state.ambient !== null || state.background !== null;
}

/* ---- Trackers ---- */

let landmarker: FaceLandmarkerType | null = null;
let segmenter: ImageSegmenterType | null = null;
let loadingFace: Promise<void> | null = null;
let loadingSeg: Promise<void> | null = null;

/** FiveM can turn WebAssembly off inside NUI (a CEF security patch did): the trackers cannot run then. */
let wasmNoticeSent = false;
function wasmAvailable() {
  if (typeof WebAssembly !== "undefined") return true;
  if (!wasmNoticeSent) {
    wasmNoticeSent = true;
    fetchNui("camLog", {
      msg: "video call effects need WebAssembly, and FiveM has turned it off inside NUI with an emergency CEF security patch. Cfx.re says they are working on a proper fix that brings WebAssembly back; face and background effects start working again on their own once it is back.",
    }).catch(() => {});
  }
  return false;
}

/** A tracker that would not start: the reason goes to the F8 console. */
function logFail(what: string, err: unknown) {
  const src = err instanceof Event ? (err.target as { src?: string } | null)?.src : undefined;
  const msg = err instanceof Error ? `${err.name}: ${err.message}` : err instanceof Event ? `${err.type} ${src ?? ""}`.trim() : String(err);
  fetchNui("camLog", { msg: `effects: ${what} failed (${msg})` }).catch(() => {});
}

async function fileset() {
  const { FilesetResolver } = await import("@mediapipe/tasks-vision");
  return FilesetResolver.forVisionTasks("mediapipe/wasm");
}

function loadFaceLandmarker(): Promise<void> {
  if (landmarker || loadingFace) return loadingFace ?? Promise.resolve();
  if (!wasmAvailable()) {
    emit({ faceStatus: "failed" });
    return Promise.resolve();
  }
  emit({ faceStatus: "loading" });
  loadingFace = (async () => {
    try {
      const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
      const files = await fileset();
      const make = (delegate: "GPU" | "CPU") =>
        FaceLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: "mediapipe/face_landmarker.task", delegate },
          runningMode: "VIDEO",
          numFaces: 1,
          minFaceDetectionConfidence: 0.4,
          minFacePresenceConfidence: 0.4,
          minTrackingConfidence: 0.4,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        });
      try {
        landmarker = await make("GPU");
      } catch (err) {
        logFail("face tracker on GPU", err);
        landmarker = await make("CPU");
      }
      emit({ faceStatus: "ready" });
    } catch (err) {
      logFail("face tracker", err);
      emit({ faceStatus: "failed" });
    } finally {
      loadingFace = null;
    }
  })();
  return loadingFace;
}

function loadSegmenter(): Promise<void> {
  if (segmenter || loadingSeg) return loadingSeg ?? Promise.resolve();
  if (!wasmAvailable()) {
    emit({ segmentStatus: "failed" });
    return Promise.resolve();
  }
  emit({ segmentStatus: "loading" });
  loadingSeg = (async () => {
    try {
      const { ImageSegmenter } = await import("@mediapipe/tasks-vision");
      const files = await fileset();
      const make = (delegate: "GPU" | "CPU") =>
        ImageSegmenter.createFromOptions(files, {
          baseOptions: { modelAssetPath: "mediapipe/selfie_segmenter.tflite", delegate },
          runningMode: "VIDEO",
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
      try {
        segmenter = await make("GPU");
      } catch (err) {
        logFail("person mask on GPU", err);
        segmenter = await make("CPU");
      }
      emit({ segmentStatus: "ready" });
    } catch (err) {
      logFail("person mask", err);
      emit({ segmentStatus: "failed" });
    } finally {
      loadingSeg = null;
    }
  })();
  return loadingSeg;
}

export function setFaceEffect(id: FaceEffectId | null) {
  emit({ face: id });
  if (id) void loadFaceLandmarker();
}

export function setAmbientEffect(id: AmbientEffectId | null) {
  emit({ ambient: id });
  particles = [];
  if (id) void loadSegmenter();
}

export function setBackgroundEffect(id: BackgroundEffectId | null) {
  emit({ background: id });
  if (id) void loadSegmenter();
}

/* ---- Face metrics ---- */

interface Point {
  x: number;
  y: number;
}

export interface FaceMetrics {
  center: Point;
  angle: number;
  eyeDist: number;
  faceWidth: number;
  top: Point;
  nose: Point;
  mouth: Point;
}

const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function toLocal(p: Point, center: Point, angle: number): Point {
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  return { x: dx * cos - dy * sin, y: dx * sin + dy * cos };
}

function metricsOf(lm: NormalizedLandmark[], w: number, h: number): FaceMetrics {
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const eyeR = mid(px(33), px(133));
  const eyeL = mid(px(362), px(263));
  const center = mid(eyeL, eyeR);
  const angle = Math.atan2(eyeL.y - eyeR.y, eyeL.x - eyeR.x);
  return {
    center,
    angle,
    eyeDist: dist(eyeL, eyeR),
    faceWidth: dist(px(234), px(454)),
    top: toLocal(px(10), center, angle),
    nose: toLocal(px(1), center, angle),
    mouth: toLocal(px(13), center, angle),
  };
}

let face: FaceMetrics | null = null;
let faceAt = 0;
let faceMissedAt = 0;
const HOLD_MS = 400;
const SMOOTH = 0.55;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function smooth(prev: FaceMetrics | null, next: FaceMetrics): FaceMetrics {
  if (!prev) return next;
  const lp = (a: Point, b: Point): Point => ({ x: lerp(a.x, b.x, SMOOTH), y: lerp(a.y, b.y, SMOOTH) });
  return {
    center: lp(prev.center, next.center),
    angle: lerp(prev.angle, next.angle, SMOOTH),
    eyeDist: lerp(prev.eyeDist, next.eyeDist, SMOOTH),
    faceWidth: lerp(prev.faceWidth, next.faceWidth, SMOOTH),
    top: lp(prev.top, next.top),
    nose: lp(prev.nose, next.nose),
    mouth: lp(prev.mouth, next.mouth),
  };
}

function trackFace(frame: HTMLCanvasElement, now: number): FaceMetrics | null {
  if (!landmarker) return null;
  const fps = store.getState().phone.videoCalls.effects.fps;
  if (now - faceAt >= 1000 / fps) {
    faceAt = now;
    try {
      const result = landmarker.detectForVideo(frame, now);
      const lm = result.faceLandmarks[0];
      if (lm && lm.length > 454) {
        face = smooth(face, metricsOf(lm, frame.width, frame.height));
        faceMissedAt = 0;
      } else if (faceMissedAt === 0) {
        faceMissedAt = now;
      }
    } catch {
      /* a bad frame, keep the last face */
    }
  }
  if (faceMissedAt !== 0 && now - faceMissedAt > HOLD_MS) face = null;
  return face;
}

/* ---- Person mask ---- */

let maskCanvas: HTMLCanvasElement | null = null;
let maskAt = 0;
let maskValid = false;
let personCanvas: HTMLCanvasElement | null = null;
let bgCanvas: HTMLCanvasElement | null = null;

/** Refreshes the alpha mask of the player at the effects rate; false while nothing usable exists. */
function trackMask(frame: HTMLCanvasElement, now: number): boolean {
  if (!segmenter) return false;
  const fps = store.getState().phone.videoCalls.effects.fps;
  if (now - maskAt < 1000 / fps) return maskValid;
  maskAt = now;
  try {
    const result = segmenter.segmentForVideo(frame, now);
    const mask = result.confidenceMasks?.[0];
    if (mask) {
      const w = mask.width;
      const h = mask.height;
      if (!maskCanvas) maskCanvas = document.createElement("canvas");
      if (maskCanvas.width !== w || maskCanvas.height !== h) {
        maskCanvas.width = w;
        maskCanvas.height = h;
      }
      const mctx = maskCanvas.getContext("2d");
      const data = mask.getAsFloat32Array();
      if (mctx) {
        const img = mctx.createImageData(w, h);
        const px = img.data;
        for (let i = 0; i < data.length; i++) {
          const a = data[i];
          // Confidence below 0.3 is background, above 0.7 fully the player, soft in between
          px[i * 4 + 3] = a <= 0.3 ? 0 : a >= 0.7 ? 255 : Math.round(((a - 0.3) / 0.4) * 255);
        }
        mctx.putImageData(img, 0, 0);
        maskValid = true;
      }
    }
    (result as { close?: () => void }).close?.();
  } catch {
    /* keep the previous mask */
  }
  return maskValid;
}

/** The player cut out of the frame (alpha from the mask, edges softened). */
function personLayer(frame: HTMLCanvasElement): HTMLCanvasElement | null {
  if (!maskCanvas || !maskValid) return null;
  if (!personCanvas) personCanvas = document.createElement("canvas");
  if (personCanvas.width !== frame.width || personCanvas.height !== frame.height) {
    personCanvas.width = frame.width;
    personCanvas.height = frame.height;
  }
  const ctx = personCanvas.getContext("2d");
  if (!ctx) return null;
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  ctx.drawImage(frame, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.filter = "blur(2px)";
  ctx.drawImage(maskCanvas, 0, 0, frame.width, frame.height);
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-over";
  return personCanvas;
}

function drawBackground(ctx: CanvasRenderingContext2D, frame: HTMLCanvasElement, id: BackgroundEffectId) {
  const w = frame.width;
  const h = frame.height;
  const gradient = GRADIENTS[id];
  if (gradient) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, gradient[0]);
    g.addColorStop(1, gradient[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  if (!bgCanvas) bgCanvas = document.createElement("canvas");
  if (bgCanvas.width !== w || bgCanvas.height !== h) {
    bgCanvas.width = w;
    bgCanvas.height = h;
  }
  const bctx = bgCanvas.getContext("2d");
  if (!bctx) return;
  bctx.filter = id === "blur" ? "blur(10px)" : id === "mono" ? "grayscale(1) blur(2px)" : "brightness(0.35) blur(4px)";
  bctx.drawImage(frame, 0, 0);
  bctx.filter = "none";
  ctx.drawImage(bgCanvas, 0, 0);
}

/* ---- Particles ---- */

interface Particle {
  x: number;
  y: number;
  size: number;
  phase: number;
  rot: number;
  glyph: string;
  color: string;
}

let particles: Particle[] = [];
let particlesAt = 0;
const CONFETTI_COLORS = ["#ff2d55", "#ffd60a", "#0a84ff", "#34c759", "#bf5af2", "#ff9f0a"];

function spawn(preset: ParticlePreset, fromEdge: boolean): Particle {
  const rising = preset.vy < 0;
  return {
    x: Math.random(),
    y: fromEdge ? (rising ? 1.1 : -0.1) : Math.random(),
    size: preset.size[0] + Math.random() * (preset.size[1] - preset.size[0]),
    phase: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2,
    glyph: preset.glyphs.length ? preset.glyphs[Math.floor(Math.random() * preset.glyphs.length)] : "",
    color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
  };
}

const EMOJI_FONT = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';

function drawParticles(ctx: CanvasRenderingContext2D, w: number, h: number, id: AmbientEffectId, now: number) {
  const preset = PARTICLES[id];
  if (particles.length !== preset.count) particles = Array.from({ length: preset.count }, () => spawn(preset, false));
  const dt = particlesAt ? Math.min(0.1, (now - particlesAt) / 1000) : 0;
  particlesAt = now;
  const rising = preset.vy < 0;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.y += preset.vy * dt * (0.7 + p.size * 3);
    p.phase += dt * 1.5;
    if (preset.spin) p.rot += dt * 2;
    if ((rising && p.y < -0.15) || (!rising && p.y > 1.15)) particles[i] = spawn(preset, true);
    const x = (p.x + Math.sin(p.phase) * preset.sway) * w;
    const y = p.y * h;
    const size = p.size * h;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(preset.spin ? p.rot : Math.sin(p.phase) * 0.15);
    if (p.glyph) {
      ctx.font = `${size}px ${EMOJI_FONT}`;
      ctx.fillStyle = "#ffffff";
      ctx.fillText(p.glyph, 0, 0);
    } else {
      ctx.fillStyle = p.color;
      ctx.fillRect(-size / 2, -size / 4, size, size / 2);
    }
    ctx.restore();
  }
}

/* ---- Face drawing ---- */

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
  ctx.lineTo(x + w, y + h - r);
  ctx.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 1.5 * Math.PI);
  ctx.closePath();
}

function drawGlasses(ctx: CanvasRenderingContext2D, f: FaceMetrics) {
  const lensW = f.eyeDist * 0.78;
  const lensH = f.eyeDist * 0.5;
  const gap = f.eyeDist - lensW;
  ctx.strokeStyle = "#1c1c22";
  ctx.lineWidth = f.eyeDist * 0.07;
  for (const sx of [-1, 1]) {
    const x = sx * f.eyeDist * 0.5 - lensW / 2;
    ctx.fillStyle = "rgba(15,15,20,0.88)";
    roundedRect(ctx, x, -lensH / 2, lensW, lensH, lensH * 0.35);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    roundedRect(ctx, x + lensW * 0.12, -lensH * 0.38, lensW * 0.3, lensH * 0.18, lensH * 0.09);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-gap / 2, -lensH * 0.15);
  ctx.lineTo(gap / 2, -lensH * 0.15);
  ctx.moveTo(-f.eyeDist * 0.5 - lensW / 2, -lensH * 0.1);
  ctx.lineTo(-f.faceWidth * 0.55, -lensH * 0.05);
  ctx.moveTo(f.eyeDist * 0.5 + lensW / 2, -lensH * 0.1);
  ctx.lineTo(f.faceWidth * 0.55, -lensH * 0.05);
  ctx.stroke();
}

function drawHat(ctx: CanvasRenderingContext2D, f: FaceMetrics) {
  const baseY = f.top.y + f.eyeDist * 0.15;
  const w = f.faceWidth * 0.62;
  const h = f.faceWidth * 0.95;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-w / 2, baseY);
  ctx.lineTo(w / 2, baseY);
  ctx.lineTo(0, baseY - h);
  ctx.closePath();
  ctx.clip();
  const colors = ["#ff2d55", "#ffd60a", "#0a84ff", "#34c759"];
  const stripe = h / 6;
  for (let i = -1; i < 8; i++) {
    ctx.fillStyle = colors[(i + 10) % colors.length];
    ctx.beginPath();
    ctx.moveTo(-w, baseY - i * stripe);
    ctx.lineTo(w, baseY - i * stripe - w * 0.8);
    ctx.lineTo(w, baseY - (i + 1) * stripe - w * 0.8);
    ctx.lineTo(-w, baseY - (i + 1) * stripe);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, baseY - h, f.eyeDist * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

function drawMustache(ctx: CanvasRenderingContext2D, f: FaceMetrics) {
  const y = f.nose.y + (f.mouth.y - f.nose.y) * 0.45;
  const w = f.eyeDist * 0.9;
  const h = f.eyeDist * 0.28;
  ctx.fillStyle = "#2b1d14";
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(sx * w * 0.3, y - h * 0.9, sx * w * 0.8, y - h * 0.5, sx * w, y - h * 0.9);
    ctx.bezierCurveTo(sx * w * 0.9, y + h * 0.3, sx * w * 0.4, y + h * 0.5, 0, y + h * 0.25);
    ctx.closePath();
    ctx.fill();
  }
}

function drawEars(ctx: CanvasRenderingContext2D, f: FaceMetrics) {
  const y = f.top.y - f.eyeDist * 0.05;
  const s = f.faceWidth * 0.32;
  for (const sx of [-1, 1]) {
    const x = sx * f.faceWidth * 0.36;
    ctx.fillStyle = "#e9a066";
    ctx.beginPath();
    ctx.moveTo(x - s * 0.55, y + s * 0.15);
    ctx.lineTo(x + s * 0.55, y + s * 0.15);
    ctx.lineTo(x + sx * s * 0.15, y - s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f7b7c9";
    ctx.beginPath();
    ctx.moveTo(x - s * 0.3, y + s * 0.05);
    ctx.lineTo(x + s * 0.3, y + s * 0.05);
    ctx.lineTo(x + sx * s * 0.1, y - s * 0.62);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCrown(ctx: CanvasRenderingContext2D, f: FaceMetrics) {
  const baseY = f.top.y + f.eyeDist * 0.05;
  const w = f.faceWidth * 0.8;
  const h = f.faceWidth * 0.42;
  ctx.fillStyle = "#f5c518";
  ctx.strokeStyle = "#c99a00";
  ctx.lineWidth = f.eyeDist * 0.05;
  ctx.beginPath();
  ctx.moveTo(-w / 2, baseY);
  ctx.lineTo(-w / 2, baseY - h * 0.7);
  ctx.lineTo(-w * 0.25, baseY - h * 0.35);
  ctx.lineTo(0, baseY - h);
  ctx.lineTo(w * 0.25, baseY - h * 0.35);
  ctx.lineTo(w / 2, baseY - h * 0.7);
  ctx.lineTo(w / 2, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const jewels = ["#ff2d55", "#0a84ff", "#34c759"];
  [-w * 0.3, 0, w * 0.3].forEach((x, i) => {
    ctx.fillStyle = jewels[i];
    ctx.beginPath();
    ctx.arc(x, baseY - h * 0.2, f.eyeDist * 0.09, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawNose(ctx: CanvasRenderingContext2D, f: FaceMetrics) {
  const r = f.eyeDist * 0.3;
  const g = ctx.createRadialGradient(f.nose.x - r * 0.3, f.nose.y - r * 0.3, r * 0.1, f.nose.x, f.nose.y, r);
  g.addColorStop(0, "#ff7a7a");
  g.addColorStop(1, "#d61f1f");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(f.nose.x, f.nose.y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawSticker(ctx: CanvasRenderingContext2D, f: FaceMetrics, s: EmojiSticker) {
  const size = f.faceWidth * s.scale;
  const anchor = s.anchor === "top" ? f.top : s.anchor === "nose" ? f.nose : s.anchor === "mouth" ? f.mouth : { x: 0, y: 0 };
  ctx.font = `${size}px ${EMOJI_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(s.emoji, anchor.x, anchor.y + s.dy * f.faceWidth);
}

const VECTOR: Partial<Record<FaceEffectId, (ctx: CanvasRenderingContext2D, f: FaceMetrics) => void>> = {
  glasses: drawGlasses,
  hat: drawHat,
  mustache: drawMustache,
  ears: drawEars,
  crown: drawCrown,
  nose: drawNose,
};

function drawFace(ctx: CanvasRenderingContext2D, id: FaceEffectId, f: FaceMetrics) {
  ctx.save();
  ctx.translate(f.center.x, f.center.y);
  ctx.rotate(f.angle);
  const vector = VECTOR[id];
  const sticker = STICKERS[id];
  if (vector) vector(ctx, f);
  else if (sticker) drawSticker(ctx, f, sticker);
  ctx.restore();
}

/* ---- Compositor ---- */

/** Paints one outgoing frame: background, particles, the player, the face sticker. */
export function renderEffects(ctx: CanvasRenderingContext2D, frame: HTMLCanvasElement, now: number) {
  const { face: tgiFace, ambient, background } = state;
  const w = frame.width;
  const h = frame.height;
  const needMask = ambient !== null || background !== null;
  const hasMask = needMask && trackMask(frame, now);
  const person = hasMask ? personLayer(frame) : null;

  if (background && person) drawBackground(ctx, frame, background);
  else ctx.drawImage(frame, 0, 0, w, h);

  if (ambient && person) {
    drawParticles(ctx, w, h, ambient, now);
    ctx.drawImage(person, 0, 0);
  } else if (person && background) {
    ctx.drawImage(person, 0, 0);
  } else if (ambient) {
    // No mask (yet): the particles float in front
    drawParticles(ctx, w, h, ambient, now);
  }

  if (tgiFace) {
    const f = trackFace(frame, now);
    if (f) drawFace(ctx, tgiFace, f);
  }
}

/** New stream: forget the last face / mask / particles. */
export function resetEffects() {
  face = null;
  faceAt = 0;
  faceMissedAt = 0;
  maskValid = false;
  maskAt = 0;
  particles = [];
  particlesAt = 0;
}
