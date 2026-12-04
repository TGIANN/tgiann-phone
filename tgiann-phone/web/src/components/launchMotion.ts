import {
  FULL,
  SCREEN_H,
  splashGlyphScale,
  splashStretch,
  type Pose,
} from "@/components/launchPose";

/**
 * Launch window motion on the compositor. The window zoom is an Spring sampled into WAAPI keyframes
 * (CEF 103 has no linear() easing), and the window crop is a non-uniform scale with the content scaled back
 * instead of an animated clip-path, so the move keeps its frame rate while other NUIs keep the main thread
 * busy. Every layer that follows the window (content, splash, a custom app's iframe) attaches with a role and
 * gets the same keyframes; one attached mid-move joins in sync through a negative delay.
 */

export interface LaunchSpring {
  response: number;
  bounce: number;
}

export interface LaunchFade {
  duration: number;
  delay?: number;
}

/** window: position, size and corners; unsquash: undoes the crop on the content; content: app reveal; splash: icon splash; fill / glyph: splash parts; backdrop: dark fill under the splash, hidden once the app is fully in. */
export type LaunchRole =
  "window" | "unsquash" | "content" | "splash" | "fill" | "glyph" | "backdrop";

type Channel = "geo" | "opacity" | "reveal";

interface Run {
  from: Pose;
  to: Pose;
  start: number;
  duration: number;
  /** Spring progress at evenly spaced times; null = linear (fade-only moves). */
  curve: number[] | null;
  keyframes: Record<"window" | "unsquash" | "fill" | "glyph", Keyframe[]>;
}

interface FadeRun {
  from: number;
  to: number;
  start: number;
  duration: number;
  delay: number;
  keyframes: Keyframe[];
  offsets: number[] | null;
}

const SAMPLES = 36;
const REVEAL_SPLASH_FROM = 0.6;

/** Spring progress (response seconds, bounce 0-1) at `t` seconds. */
function springAt({ response, bounce }: LaunchSpring, t: number): number {
  const w = (2 * Math.PI) / response;
  const z = 1 - bounce;
  if (z >= 1) return 1 - (1 + w * t) * Math.exp(-w * t);
  const wd = w * Math.sqrt(1 - z * z);
  return (
    1 -
    Math.exp(-z * w * t) *
      (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t))
  );
}

/** Time the spring stays within 0.2% of its target. */
function settleOf(spring: LaunchSpring): number {
  let settle = 0;
  for (let t = 0; t < spring.response * 3; t += 0.004)
    if (Math.abs(1 - springAt(spring, t)) > 0.002) settle = t;
  return Math.max(0.05, settle);
}

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

function lerpPose(a: Pose, b: Pose, p: number): Pose {
  return {
    x: lerp(a.x, b.x, p),
    y: lerp(a.y, b.y, p),
    scale: lerp(a.scale, b.scale, p),
    inset: lerp(a.inset, b.inset, p),
    radius: lerp(a.radius, b.radius, p),
    opacity: lerp(a.opacity, b.opacity, p),
  };
}

const isFull = (p: Pose) =>
  p.x === FULL.x &&
  p.y === FULL.y &&
  p.scale === FULL.scale &&
  p.inset <= 0 &&
  p.radius === FULL.radius;

/** Vertical scale of the window box: the visible band of the screen, scaled with the window. */
const scaleYOf = (p: Pose) =>
  Math.max(
    0.0005,
    (p.scale * (SCREEN_H - 2 * Math.max(0, p.inset))) / SCREEN_H,
  );

const u = (v: number) => `calc(var(--u) * ${v.toFixed(3)})`;

function geoFrame(
  role: "window" | "unsquash" | "fill" | "glyph",
  p: Pose,
  glyphFrom: number,
  glyphEnd: number,
): Keyframe {
  const sx = Math.max(0.0005, p.scale);
  const sy = scaleYOf(p);
  switch (role) {
    case "window":
      return {
        transform: `translate(${u(p.x)}, ${u(p.y)}) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`,
        borderRadius: `${u(p.radius / sx)} / ${u(p.radius / sy)}`,
      };
    case "unsquash":
      return { transform: `scale(1, ${(sx / sy).toFixed(5)})` };
    case "fill":
      return { transform: `scale(1, ${splashStretch(p.inset).toFixed(5)})` };
    case "glyph":
      return {
        transform: `scale(${splashGlyphScale([p.scale, glyphFrom], glyphEnd).toFixed(5)})`,
      };
  }
}

/** Resting style of a role at a pose: a full-screen window drops its transform and corner override. */
function restStyle(
  role: "window" | "unsquash" | "fill" | "glyph",
  p: Pose,
  glyphFrom: number,
  glyphEnd: number,
): { transform: string; borderRadius?: string } {
  if (role === "window" || role === "unsquash") {
    if (isFull(p))
      return role === "window"
        ? { transform: "none", borderRadius: "" }
        : { transform: "none" };
  }
  const frame = geoFrame(role, p, glyphFrom, glyphEnd);
  return {
    transform: frame.transform as string,
    borderRadius: frame.borderRadius as string | undefined,
  };
}

const splashOpacityOf = (reveal: number) =>
  reveal <= REVEAL_SPLASH_FROM
    ? 1
    : Math.max(0, 1 - (reveal - REVEAL_SPLASH_FROM) / (1 - REVEAL_SPLASH_FROM));

/** CSS ease-out (0, 0, 0.58, 1) value at linear time t, for reading a fade mid-way. */
function easeOutAt(t: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const s = (lo + hi) / 2;
    const x = 3 * (1 - s) * s * s * 0.58 + s * s * s;
    if (x < t) lo = s;
    else hi = s;
  }
  const s = (lo + hi) / 2;
  return 3 * (1 - s) * (1 - s) * s * 0 + 3 * (1 - s) * s * s + s * s * s;
}

export class LaunchMotion {
  private targets = new Map<HTMLElement, LaunchRole>();
  private anims = new Map<HTMLElement, Partial<Record<Channel, Animation>>>();
  private run: Run | null = null;
  private rest: Pose;
  private fade: FadeRun | null = null;
  private opacityRest: number;
  private revealRun: FadeRun | null = null;
  private revealRest = 0;
  private glyphFrom: number;
  private readonly glyphEnd: number;

  constructor(pose: Pose, glyphFrom: number, glyphEnd: number) {
    this.rest = pose;
    this.opacityRest = pose.opacity;
    this.glyphFrom = glyphFrom;
    this.glyphEnd = glyphEnd;
  }

  /** Pose right now (mid-move included). */
  pose(): Pose {
    const run = this.run;
    if (!run) return { ...this.rest, opacity: this.opacityNow() };
    const t = Math.min(
      1,
      (performance.now() - run.start) / (run.duration * 1000),
    );
    const p = run.curve ? this.curveAt(run.curve, t) : t;
    return { ...lerpPose(run.from, run.to, p), opacity: this.opacityNow() };
  }

  setGlyphFrom(value: number) {
    this.glyphFrom = value;
  }

  attach(el: HTMLElement, role: LaunchRole): () => void {
    this.targets.set(el, role);
    this.sync(el, role);
    return () => {
      this.targets.delete(el);
      const anims = this.anims.get(el);
      if (anims) Object.values(anims).forEach((a) => a?.cancel());
      this.anims.delete(el);
    };
  }

  /** Moves the window to `to` on the spring (null: linear over the fade), the window opacity on `fade` or with the move. */
  play(
    to: Pose,
    spring: LaunchSpring | null,
    fade?: LaunchFade,
  ): Promise<void> {
    const from = this.pose();
    const duration = spring ? settleOf(spring) : (fade?.duration ?? 0);
    const curve = spring
      ? Array.from({ length: SAMPLES + 1 }, (_, i) =>
          springAt(spring, (duration * i) / SAMPLES),
        )
      : null;
    const steps = curve ?? [0, 1];
    const poses = steps.map((p) => lerpPose(from, to, p));
    const frames = (role: "window" | "unsquash" | "fill" | "glyph") =>
      poses.map((p) => geoFrame(role, p, this.glyphFrom, this.glyphEnd));
    this.run = {
      from,
      to,
      start: performance.now(),
      duration,
      curve,
      keyframes: {
        window: frames("window"),
        unsquash: frames("unsquash"),
        fill: frames("fill"),
        glyph: frames("glyph"),
      },
    };
    this.rest = to;

    const opacityFade = fade ?? { duration };
    const opacityKeys =
      fade || !curve
        ? [{ opacity: from.opacity }, { opacity: to.opacity }]
        : curve.map((p) => ({ opacity: lerp(from.opacity, to.opacity, p) }));
    this.fade = {
      from: from.opacity,
      to: to.opacity,
      start: performance.now(),
      duration: opacityFade.duration,
      delay: opacityFade.delay ?? 0,
      keyframes: opacityKeys,
      offsets: fade || !curve ? null : curve.map((_, i) => i / SAMPLES),
    };
    this.opacityRest = to.opacity;

    for (const [el, role] of this.targets) this.sync(el, role, "geo");
    for (const [el, role] of this.targets)
      if (role === "window") this.sync(el, role, "opacity");

    const run = this.run;
    const total = Math.max(
      duration,
      opacityFade.duration + (opacityFade.delay ?? 0),
    );
    return new Promise((resolve) => {
      window.setTimeout(() => {
        if (this.run === run) this.run = null;
        resolve();
      }, total * 1000);
    });
  }

  /** App content in (1) or out (0) over the splash; the splash fades out over the last part of the reveal. */
  reveal(to: number, duration: number) {
    const from = this.revealNow();
    const steps = 10;
    this.revealRun = {
      from,
      to,
      start: performance.now(),
      duration,
      delay: 0,
      keyframes: Array.from({ length: steps + 1 }, (_, i) => ({
        opacity: lerp(from, to, easeOutAt(i / steps)),
      })),
      offsets: null,
    };
    this.revealRest = to;
    for (const [el, role] of this.targets)
      if (role === "content" || role === "splash" || role === "backdrop")
        this.sync(el, role, "reveal");
  }

  private curveAt(curve: number[], t: number): number {
    const at = t * SAMPLES;
    const i = Math.min(SAMPLES - 1, Math.floor(at));
    return lerp(curve[i], curve[i + 1], at - i);
  }

  private opacityNow(): number {
    const fade = this.fade;
    if (!fade) return this.opacityRest;
    const elapsed = (performance.now() - fade.start) / 1000 - fade.delay;
    if (elapsed <= 0) return fade.from;
    if (fade.duration <= 0 || elapsed >= fade.duration) return fade.to;
    return lerp(fade.from, fade.to, easeOutAt(elapsed / fade.duration));
  }

  private revealNow(): number {
    const run = this.revealRun;
    if (!run) return this.revealRest;
    const t = (performance.now() - run.start) / 1000 / run.duration;
    if (run.duration <= 0 || t >= 1) return run.to;
    return lerp(run.from, run.to, easeOutAt(Math.max(0, t)));
  }

  /** Starts (or joins mid-way) the channel's animation on one element, or writes its resting style. */
  private sync(el: HTMLElement, role: LaunchRole, only?: Channel) {
    const anims = this.anims.get(el) ?? {};
    this.anims.set(el, anims);
    const start = (
      channel: Channel,
      keyframes: Keyframe[],
      begin: number,
      duration: number,
      delay: number,
      onRest: () => void,
    ) => {
      anims[channel]?.cancel();
      delete anims[channel];
      const elapsed = (performance.now() - begin) / 1000;
      if (duration <= 0 || elapsed >= duration + delay) {
        onRest();
        return;
      }
      const anim = el.animate(keyframes, {
        duration: duration * 1000,
        delay: (delay - elapsed) * 1000,
        easing: "linear",
        fill: "both",
      });
      anims[channel] = anim;
      anim.onfinish = () => {
        if (anims[channel] !== anim) return;
        onRest();
        anim.cancel();
        delete anims[channel];
      };
    };

    // Dark fill behind the splash: only drawn while the app is not fully in. A light app over it would let
    // hairline seams of its layers show the dark through (old CEF)
    if (role === "backdrop") {
      if (only && only !== "reveal") return;
      const restBackdrop = () => {
        el.style.visibility = this.revealRest >= 1 ? "hidden" : "visible";
      };
      const run = this.revealRun;
      if (!run) return restBackdrop();
      el.style.visibility = "visible";
      start("reveal", [{ opacity: 1 }, { opacity: 1 }], run.start, run.duration, 0, restBackdrop);
      return;
    }

    if (role === "content" || role === "splash") {
      if (only && only !== "reveal") return;
      const run = this.revealRun;
      const restReveal = () => {
        el.style.opacity = String(
          role === "content"
            ? this.revealRest
            : splashOpacityOf(this.revealRest),
        );
        if (role === "splash")
          el.style.visibility = this.revealRest >= 1 ? "hidden" : "visible";
      };
      if (!run) return restReveal();
      if (role === "splash") el.style.visibility = "visible";
      const keys =
        role === "content"
          ? run.keyframes
          : run.keyframes.map((k) => ({
              opacity: splashOpacityOf(k.opacity as number),
            }));
      start("reveal", keys, run.start, run.duration, 0, restReveal);
      return;
    }

    if (!only || only === "geo") {
      const run = this.run;
      const restGeo = () => {
        const style = restStyle(role, this.rest, this.glyphFrom, this.glyphEnd);
        el.style.transform = style.transform;
        if (style.borderRadius !== undefined)
          el.style.borderRadius = style.borderRadius;
      };
      if (run)
        start("geo", run.keyframes[role], run.start, run.duration, 0, restGeo);
      else restGeo();
    }

    if (role === "window" && (!only || only === "opacity")) {
      const fade = this.fade;
      const restOpacity = () => {
        el.style.opacity =
          this.opacityRest >= 1 ? "" : String(this.opacityRest);
      };
      if (!fade) return restOpacity();
      const keys = fade.offsets
        ? fade.keyframes.map((k, i) => ({ ...k, offset: fade.offsets![i] }))
        : fade.keyframes;
      start(
        "opacity",
        keys,
        fade.start,
        fade.duration,
        fade.delay,
        restOpacity,
      );
    }
  }
}
