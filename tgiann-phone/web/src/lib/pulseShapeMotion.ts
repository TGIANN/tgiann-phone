import { spring, type Transition } from "motion/react";

/** Box of the pulse shape in phone units: size, corner radius and its top inside the shape box. */
export interface ShapeBox {
  w: number;
  h: number;
  r: number;
  y: number;
}

type Key = keyof ShapeBox;
const KEYS: Key[] = ["w", "h", "r", "y"];

type Generator = ReturnType<typeof spring>;

interface Channel {
  from: number;
  to: number;
  /** Spring of this channel; null = eased tween. */
  gen: Generator | null;
}

interface Run {
  duration: number;
  channels: Record<Key, Channel>;
  anim: Animation;
}

/** One keyframe per 60 Hz frame: WAAPI interpolates linearly between them. */
const STEP_MS = 1000 / 60;
const MAX_MS = 3000;

/** CSS ease-out (0, 0, 0.58, 1) at linear time t. */
function easeOut(t: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const s = (lo + hi) / 2;
    const x = 3 * (1 - s) * s * s * 0.58 + s * s * s;
    if (x < t) lo = s;
    else hi = s;
  }
  const s = (lo + hi) / 2;
  return 3 * (1 - s) * s * s + s * s * s;
}

/**
 * The pulse shape's morph without a per-frame script: the spring (Motion's own generator, so it matches the old
 * motion values exactly; a time-defined spring starts from rest, Motion drops velocity for those) is sampled into
 * clip-path keyframes and played by WAAPI with linear easing; a retarget starts from the box on screen. The frame builder clamps every sample, so the shape never shrinks below the hole or
 * past the screen edges while it bounces.
 */
export class PulseShapeMotion {
  private el: HTMLElement | null = null;
  private box: ShapeBox;
  private run: Run | null = null;
  private readonly frame: (box: ShapeBox) => string;

  constructor(box: ShapeBox, frame: (box: ShapeBox) => string) {
    this.box = box;
    this.frame = frame;
  }

  attach(el: HTMLElement | null) {
    if (el === this.el) return;
    this.stop();
    this.el = el;
    if (el) el.style.clipPath = this.frame(this.box);
  }

  /** The box on screen right now, mid-move included (the animation's own clock, not wall time). */
  private now(): ShapeBox {
    const run = this.run;
    const t = Number(run?.anim.currentTime ?? Infinity);
    if (!run || t >= run.duration) return { ...this.box };
    const box = { ...this.box };
    for (const key of KEYS) {
      const c = run.channels[key];
      box[key] = c.gen ? (c.gen.next(t).value as number) : c.from + (c.to - c.from) * easeOut(t / run.duration);
    }
    return box;
  }

  private stop() {
    const run = this.run;
    this.run = null;
    run?.anim.cancel();
  }

  /** Moves the shape to `to` with the pulse transition: a spring (bounce + duration) or a tween; 0 s jumps. */
  to(to: ShapeBox, transition: Transition) {
    // Already heading there: restarting would stall the move
    if (this.run && KEYS.every((k) => this.box[k] === to[k])) return;
    const from = this.now();
    this.stop();
    this.box = to;
    const el = this.el;
    if (!el) return;
    const t = transition as { type?: string; bounce?: number; duration?: number };
    const seconds = t.duration ?? 0;
    if (seconds <= 0 || KEYS.every((k) => from[k] === to[k])) {
      el.style.clipPath = this.frame(to);
      return;
    }
    const springy = t.type === "spring";
    const channels = {} as Record<Key, Channel>;
    for (const key of KEYS)
      channels[key] = {
        from: from[key],
        to: to[key],
        gen: springy
          ? spring({ keyframes: [from[key], to[key]], duration: seconds * 1000, bounce: t.bounce })
          : null,
      };

    let duration = seconds * 1000;
    if (springy) {
      duration = STEP_MS;
      while (duration < MAX_MS && !KEYS.every((k) => channels[k].gen!.next(duration).done)) duration += STEP_MS;
    }
    const frames: Keyframe[] = [];
    const steps = Math.max(1, Math.round(duration / STEP_MS));
    for (let i = 0; i <= steps; i++) {
      const ms = (i / steps) * duration;
      const b = { ...to };
      for (const key of KEYS) {
        const c = channels[key];
        b[key] = c.gen ? (c.gen.next(ms).value as number) : c.from + (c.to - c.from) * easeOut(ms / duration);
      }
      frames.push({ clipPath: this.frame(b) });
    }
    el.style.clipPath = this.frame(to);
    const anim = el.animate(frames, { duration, easing: "linear" });
    const run: Run = { duration, channels, anim };
    this.run = run;
    anim.onfinish = () => {
      if (this.run === run) this.run = null;
    };
  }
}
