import { useEffect, useRef, useState, type RefObject } from "react";
import type { PetAnim, PetMood } from "@/lib/pets";

/** What the pet is doing: an animation, where it heads (phone units from the area's left) and how long it takes. */
export interface PetPose {
  anim: PetAnim;
  x: number;
  /** Where the move to `x` starts. */
  from: number;
  /** Seconds the move to `x` takes, 0 = stays put. */
  move: number;
  /** This move jumps over the avoided spot. */
  hop: boolean;
  facing: -1 | 1;
  /** Bumps on every new pose: restarts one-shot effects. */
  seq: number;
}

interface Step {
  anim: PetAnim;
  /** Target x; undefined = stays where it is. */
  to?: number;
  speed?: number;
  ms?: number;
  /** Goes exactly to `to` (a leg of a split walk). */
  exact?: boolean;
  /** Jumps over the avoided spot in HOP_S. */
  hop?: boolean;
}

const WALK_SPEED = 12;
const LAZY_SPEED = 8;
const RUN_SPEED = 30;
const MIN_TRIP = 12;
/** Seconds a jump over the avoided spot takes, whatever the walking pace. */
const HOP_S = 0.55;
/** Slack for the measured position at the avoided spot's edges (layout rounding). */
const EDGE_TOL = 0.5;

const pick = <T>(weights: [T, number][]): T => {
  let roll = Math.random() * weights.reduce((sum, [, w]) => sum + w, 0);
  for (const [value, w] of weights) {
    roll -= w;
    if (roll <= 0) return value;
  }
  return weights[0][0];
};
const between = (min: number, max: number) => min + Math.random() * (max - min);

/** Living behaviour: wanders, sits and naps by mood, gets excited by notifications and reacts to petting. Runs only while `active`. */
export function usePetBrain(
  range: { min: number; max: number },
  /** Width of the area in phone units. */
  areaUnits: number,
  mood: PetMood,
  active: boolean,
  area: RefObject<HTMLDivElement | null>,
  body: RefObject<HTMLDivElement | null>,
  /** Spots it walks across but never stops on (the camera hole), as pet x from min to max. */
  avoid?: { min: number; max: number },
) {
  const [pose, setPose] = useState<PetPose>(() => ({
    anim: "idle",
    x: range.min,
    from: range.min,
    move: 0,
    hop: false,
    facing: -1,
    seq: 0,
  }));
  const queue = useRef<Step[]>([]);
  const timer = useRef<number | null>(null);
  const run = useRef<() => void>(() => {});

  /** Where the pet stands right now (phone units), also halfway through a move. */
  const currentX = (fallback: number) => {
    const box = area.current?.getBoundingClientRect();
    const pet = body.current?.getBoundingClientRect();
    if (!box || !pet || box.width === 0) return fallback;
    return ((pet.left - box.left) * areaUnits) / box.width;
  };

  const plan = (): Step[] => {
    if (mood === "sleepy") return [{ anim: "sleep", ms: 20000 }];
    const choice =
      mood === "happy"
        ? pick<"walk" | "run" | "idle" | "sit">([
            ["walk", 3],
            ["run", 2],
            ["idle", 1],
            ["sit", 1],
          ])
        : mood === "lazy"
          ? pick<"walk" | "run" | "idle" | "sit">([
              ["walk", 1],
              ["idle", 1],
              ["sit", 4],
            ])
          : pick<"walk" | "run" | "idle" | "sit">([
              ["walk", 3],
              ["idle", 2],
              ["sit", 2],
            ]);
    if (choice === "walk" || choice === "run") {
      const speed =
        choice === "run"
          ? RUN_SPEED
          : mood === "lazy"
            ? LAZY_SPEED
            : WALK_SPEED;
      return [{ anim: choice, to: between(range.min, range.max), speed }];
    }
    if (choice === "sit")
      return [
        {
          anim: "sit",
          ms: mood === "lazy" ? between(8000, 15000) : between(4000, 9000),
        },
      ];
    return [{ anim: "idle", ms: between(2000, 5000) }];
  };

  useEffect(() => {
    run.current = () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
      if (!active) return;
      if (queue.current.length === 0) queue.current = plan();
      let step = queue.current.shift()!;
      const from = currentX(pose.x);
      if (avoid && from > avoid.min + EDGE_TOL && from < avoid.max - EDGE_TOL) {
        // Cut off mid-jump: land on the far side first, then do the step
        queue.current.unshift(step);
        step = { anim: "run", to: pose.facing > 0 ? avoid.max : avoid.min, hop: true };
      }
      let to = step.to ?? from;
      if (step.to !== undefined && !step.exact && !step.hop) {
        if (Math.abs(to - from) < MIN_TRIP)
          to = from < (range.min + range.max) / 2 ? range.max : range.min;
        if (avoid) {
          if (to > avoid.min && to < avoid.max)
            to = to - avoid.min < avoid.max - to ? avoid.min : avoid.max;
          // Crossing the spot: walk to its edge, jump over, walk on
          const start = from <= avoid.min + EDGE_TOL ? avoid.min : avoid.max;
          const end = to <= avoid.min ? avoid.min : avoid.max;
          if (start !== end) {
            queue.current.unshift({ ...step, to: end, hop: true }, { ...step, to, exact: true });
            to = start;
          }
        }
      }
      const move =
        step.to === undefined ? 0 : step.hop ? HOP_S : Math.abs(to - from) / (step.speed ?? WALK_SPEED);
      setPose((p) => ({
        anim: step.anim,
        x: to,
        from,
        move,
        hop: !!step.hop,
        facing: step.to !== undefined ? (to > from ? 1 : -1) : p.facing,
        seq: p.seq + 1,
      }));
      timer.current = window.setTimeout(
        () => run.current(),
        step.ms ?? move * 1000,
      );
    };
  });

  useEffect(() => {
    if (active) run.current();
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
    };
  }, [active, mood]);

  /** Interrupts whatever it does with these steps. */
  const interrupt = (steps: Step[]) => {
    queue.current = steps;
    if (active) run.current();
  };

  return {
    pose,
    /** A notification came in: a look up, then a dash across and back. */
    excite: () =>
      interrupt([
        { anim: "alert", ms: 700 },
        { anim: "run", to: range.max, speed: RUN_SPEED },
        { anim: "run", to: range.min, speed: RUN_SPEED },
        { anim: "idle", ms: 1500 },
      ]),
    /** Petted: stops and looks up, a nap only pauses. */
    pet: () =>
      interrupt(
        mood === "sleepy"
          ? [{ anim: "alert", ms: 1400 }]
          : [
              { anim: "alert", ms: 900 },
              { anim: "sit", ms: 2500 },
            ],
      ),
  };
}
