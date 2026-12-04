import { useEffect, useRef } from "react";
import { useAppSelector } from "@/app/hooks";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { isVoiceTalking } from "@/lib/voiceLevel";
import { VOICE_RED } from "@/components/apps/voice/RecordButton";
import { formatRulerTime } from "@/components/apps/voice/voiceUtils";

/* ---- Geometry (design units, Figma 36:881) ---- */
export const WAVE_W = 390;
/** Ruler labels + tick strip above the white capture area. */
const RULER_H = 28;
const AREA_H = 350;
export const WAVE_H = RULER_H + AREA_H;
/** Newest sample sits on the red playhead line. */
const PLAYHEAD_X = WAVE_W / 2 + 17;
const BAR_W = 4;
const BAR_STEP = 8;
const BAR_MAX = 120;
const BAR_MIN = 4;
/** One bar per sample, ten samples a second: 80u per two seconds. */
const SAMPLE_MS = 100;
const PX_PER_SEC = (1000 / SAMPLE_MS) * BAR_STEP;
const LABEL_EVERY_SEC = 2;
const TICK_EVERY_SEC = 0.5;

function roundedBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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
  ctx.fill();
}

interface VoiceWaveformProps {
  /** Epoch ms the capture started; null while idle. Samples are taken while it runs, the ruler follows it. */
  recordingSince: number | null;
}

/** Scrolling bar waveform under a time ruler. Bars are voice activity from Lua
 *  (someone in range talking) with a natural jitter, not real levels: the
 *  audio never passes through the NUI. Canvas so hundreds of bars cost nothing. */
export default function VoiceWaveform({ recordingSince }: VoiceWaveformProps) {
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const samples = useRef<number[]>([]);
  const lastSampleAt = useRef(0);
  const recording = recordingSince !== null;

  useEffect(() => {
    if (!recording) {
      samples.current = [];
      lastSampleAt.current = 0;
    }
  }, [recording]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    const barColor = dark ? "rgba(255,255,255,0.5)" : "rgba(17,17,17,0.5)";
    const midLine = dark ? "rgba(255,255,255,0.14)" : "rgba(17,17,17,0.12)";
    const tickColor = dark ? "rgba(255,255,255,0.22)" : "rgba(17,17,17,0.18)";
    const maxSamples = Math.ceil(PLAYHEAD_X / BAR_STEP) + 2;

    // Idle frames never change: loop only while recording, draw once otherwise
    const draw = (now: number) => {
      if (recording) frame = requestAnimationFrame(draw);
      const u = (window.innerHeight * 0.75) / 844;
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(WAVE_W * u * dpr);
      const h = Math.round(WAVE_H * u * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const s = u * dpr;

      if (recording && now - lastSampleAt.current >= SAMPLE_MS) {
        lastSampleAt.current = now;
        const level = isVoiceTalking() ? 0.25 + Math.random() * 0.75 : 0.03 + Math.random() * 0.03;
        samples.current.push(level);
        if (samples.current.length > maxSamples) samples.current.shift();
      }

      ctx.clearRect(0, 0, w, h);
      // Capture area
      ctx.fillStyle = t.card;
      ctx.fillRect(0, RULER_H * s, w, AREA_H * s);
      const midY = (RULER_H + AREA_H / 2) * s;
      ctx.setLineDash([3 * s, 3 * s]);
      ctx.strokeStyle = midLine;
      ctx.lineWidth = 1 * s;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ruler: labels every 2 s, ticks every 0.5 s, anchored to the playhead
      const elapsedSec = recordingSince === null ? 0 : Math.max(0, Date.now() - recordingSince) / 1000;
      ctx.fillStyle = t.muted;
      ctx.font = `${10 * s}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const firstTick = Math.max(0, Math.floor((elapsedSec - PLAYHEAD_X / PX_PER_SEC) / TICK_EVERY_SEC) * TICK_EVERY_SEC);
      const lastTick = elapsedSec + (WAVE_W - PLAYHEAD_X) / PX_PER_SEC;
      ctx.strokeStyle = tickColor;
      for (let sec = firstTick; sec <= lastTick; sec += TICK_EVERY_SEC) {
        const x = (PLAYHEAD_X + (sec - elapsedSec) * PX_PER_SEC) * s;
        const major = Math.abs(sec / LABEL_EVERY_SEC - Math.round(sec / LABEL_EVERY_SEC)) < 1e-6;
        ctx.beginPath();
        ctx.moveTo(x, (RULER_H - (major ? 8 : 4)) * s);
        ctx.lineTo(x, RULER_H * s);
        ctx.stroke();
        if (major) ctx.fillText(formatRulerTime(sec), x, 2 * s);
      }

      // Bars, newest on the playhead, older ones drifting left
      ctx.fillStyle = barColor;
      const list = samples.current;
      for (let i = 0; i < list.length; i++) {
        const x = (PLAYHEAD_X - (list.length - 1 - i) * BAR_STEP) * s;
        if (x < -BAR_W * s) continue;
        const barH = Math.max(BAR_MIN, list[i] * BAR_MAX) * s;
        const r = (BAR_W / 2) * s;
        roundedBar(ctx, x - r, midY - barH / 2, BAR_W * s, barH, r);
      }

      // Playhead
      ctx.fillStyle = VOICE_RED;
      ctx.fillRect(PLAYHEAD_X * s - 0.5 * s, RULER_H * s, 1 * s, AREA_H * s);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [recording, recordingSince, dark, t.card, t.muted]);

  return <canvas ref={canvasRef} className="block" style={{ width: `calc(var(--u) * ${WAVE_W})`, height: `calc(var(--u) * ${WAVE_H})` }} />;
}
