import type { SignatureData } from "@/types/billing";

export const SIGNATURE_W = 300;
export const SIGNATURE_H = 100;

const MAX_STROKES = 60;
const MAX_POINTS = 3000;
const MAX_LENGTH = 12000;
const EPSILON = 0.6;

type Pt = { x: number; y: number };

function segmentDistance(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  if (len === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Ramer-Douglas-Peucker, iterative. */
function simplify(points: Pt[], epsilon: number): Pt[] {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [start, end] = stack.pop()!;
    let max = 0;
    let index = -1;
    for (let i = start + 1; i < end; i++) {
      const d = segmentDistance(points[i], points[start], points[end]);
      if (d > max) {
        max = d;
        index = i;
      }
    }
    if (index !== -1 && max > epsilon) {
      keep[index] = 1;
      stack.push([start, index], [index, end]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)));

function toFlat(points: Pt[]): number[] {
  const flat: number[] = [];
  for (const p of points) {
    const x = clamp(p.x, SIGNATURE_W);
    const y = clamp(p.y, SIGNATURE_H);
    const n = flat.length;
    if (n >= 2 && flat[n - 2] === x && flat[n - 1] === y) continue;
    flat.push(x, y);
  }
  return flat;
}

function build(strokes: Pt[][], epsilon: number): number[][] {
  return strokes.map((stroke) => toFlat(simplify(stroke, epsilon))).filter((s) => s.length >= 2);
}

const pointCount = (strokes: number[][]) => strokes.reduce((sum, s) => sum + s.length / 2, 0);

/** Strokes in pad layout px to the compact 300x100 JSON the server stores. */
export function encodeSignature(strokes: { x: number; y: number }[][], width: number, height: number): string {
  const scale = width > 0 ? SIGNATURE_W / width : height > 0 ? SIGNATURE_H / height : 1;
  const scaled = strokes
    .filter((s) => s.length > 0)
    .slice(0, MAX_STROKES)
    .map((s) => s.map((p) => ({ x: p.x * scale, y: p.y * scale })));

  let epsilon = EPSILON;
  let out = build(scaled, epsilon);
  for (let i = 0; i < 4 && pointCount(out) > MAX_POINTS; i++) {
    epsilon *= 2;
    out = build(scaled, epsilon);
  }

  let budget = MAX_POINTS;
  const limited: number[][] = [];
  for (const s of out) {
    if (budget <= 0) break;
    const take = Math.min(s.length / 2, budget);
    limited.push(s.slice(0, take * 2));
    budget -= take;
  }

  const data: SignatureData = { v: 1, w: SIGNATURE_W, h: SIGNATURE_H, s: limited };
  let json = JSON.stringify(data);
  while (json.length > MAX_LENGTH && data.s.length > 0) {
    const last = data.s[data.s.length - 1];
    if (last.length > 2) data.s[data.s.length - 1] = last.slice(0, Math.max(2, (last.length >> 2) * 2));
    else data.s.pop();
    json = JSON.stringify(data);
  }
  return json;
}

export function parseSignature(raw: string | null | undefined): SignatureData | null {
  if (!raw || typeof raw !== "string" || raw.length > MAX_LENGTH) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (d.v !== 1 || d.w !== SIGNATURE_W || d.h !== SIGNATURE_H || !Array.isArray(d.s)) return null;
  if (d.s.length === 0 || d.s.length > MAX_STROKES) return null;
  let total = 0;
  for (const stroke of d.s) {
    if (!Array.isArray(stroke) || stroke.length < 2 || stroke.length % 2 !== 0) return null;
    for (let i = 0; i < stroke.length; i++) {
      const n = stroke[i];
      if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > (i % 2 === 0 ? SIGNATURE_W : SIGNATURE_H)) return null;
    }
    total += stroke.length / 2;
  }
  if (total > MAX_POINTS) return null;
  return { v: 1, w: SIGNATURE_W, h: SIGNATURE_H, s: d.s as number[][] };
}

const num = (n: number) => String(Math.round(n * 10) / 10);

/** SVG path for one stroke: a dot, or a quadratic curve through the midpoints. */
export function signaturePath(stroke: number[]): string {
  const count = stroke.length >> 1;
  if (count === 0) return "";
  const x = (i: number) => stroke[i * 2];
  const y = (i: number) => stroke[i * 2 + 1];
  if (count === 1) return `M${num(x(0))} ${num(y(0))}l0.01 0`;
  let d = `M${num(x(0))} ${num(y(0))}`;
  for (let i = 1; i < count - 1; i++) {
    d += `Q${num(x(i))} ${num(y(i))} ${num((x(i) + x(i + 1)) / 2)} ${num((y(i) + y(i + 1)) / 2)}`;
  }
  d += `L${num(x(count - 1))} ${num(y(count - 1))}`;
  return d;
}
