import { useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { flushSync } from "react-dom";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { u } from "@/components/pulseGeometry";
import { SideButtonArt } from "@/components/sideButtons/SideButtons";
import { BACK_COVER, COVER, FACE, FOLD_CLIP_MARGIN, FRAME_BOX, FRAME_BOX_OPEN, HALF_W, PERSPECTIVE, hingeStyle, panelStyle } from "@/components/fold/frameBox";
import { useFoldFill } from "@/components/fold/useFoldFill";
import { selectUnfolded } from "@/store/foldSelectors";
import { endFold, toggleUnfolded } from "@/store/phoneSlice";
import type { FrameArt } from "@/lib/frameTint";

const REVEAL_MS = 150;
const STEPS = 30;
const TIMES = Array.from({ length: STEPS + 1 }, (_, index) => index / STEPS);
/** How much of the swing passes with the panel still covering the other half: the layout changes under it, so the motion never stops for the swap. */
const SWAP_AT = 0.14;
/** How far the phone body reaches past the screen, in u. */
const BODY_RIM = 9;
const BODY_R = `calc(var(--screen-r) + ${u(BODY_RIM)})`;
/** While the front of the panel shows, the live half takes the folded phone's rounded corners on the hinge side, or it pokes out behind them. */
const LEFT_HALF_HIDDEN_ROUND = `inset(${u(-BODY_RIM)} -10% ${u(-BODY_RIM)} 50% round ${BODY_R} 0 0 ${BODY_R})`;
/** While the back of the panel shows, the rims of the still left half stay hidden: the panel brings its own. The sliding box cuts the left edge. */
const LEFT_HALF_UNDER_PANEL = "polygon(110% -10%, 50% -10%, 50% 0%, -10% 0%, -10% 100%, 50% 100%, 50% 110%, 110% 110%)";
/** Never quite 0, so no hairline opens beside the hinge. */
const MIN_REACH = 4;
const RIM_SHADE = [{ filter: "brightness(1)" }, { filter: "brightness(0.55)", offset: 0.5 }, { filter: "brightness(1)" }];
const FADE_FROM_HINGE = "transparent, rgba(0,0,0,0.4) 50%, #000";
/** Share of the panel beside the hinge that stays unshaded. */
const SHADE_DEAD = 0.2;
const SHADE_CURVE = 1.35;
const SHADE_GAIN = 2;
const SHADE_STOPS = 10;

const smooth = (value: number) => value * value * (3 - 2 * value);
/** 0 with the panel flat, 1 edge-on. */
const backTilt = (angle: number) => smooth(Math.min(1, (angle + 180) / 90));
const frontTilt = (angle: number) => smooth(Math.min(1, -angle / 90));

const shadeAlpha = (edge: number) => Math.min(1, SHADE_GAIN * Math.max(0, (edge - SHADE_DEAD) / (1 - SHADE_DEAD)) ** SHADE_CURVE);
const shadeGradient = (side: "left" | "right") =>
  `linear-gradient(to ${side}, ${Array.from({ length: SHADE_STOPS + 1 }, (_, index) => `rgba(0,0,0,${shadeAlpha(index / SHADE_STOPS).toFixed(3)}) ${(index / SHADE_STOPS) * 100}%`).join(", ")})`;
const SHADE_FRONT: CSSProperties = { backgroundImage: shadeGradient("right"), transformOrigin: `${SHADE_DEAD * 100}% 50%`, opacity: 0 };
const SHADE_BACK: CSSProperties = { backgroundImage: shadeGradient("left"), transformOrigin: `${(1 - SHADE_DEAD) * 100}% 50%`, opacity: 0 };

/** Fading alone would bake the gradient's clamp in and show as a dark line: the shade stretches from the unshaded zone as it grows. */
function shadeFrame(tilt: number): Keyframe {
  const turn = Math.max(tilt, 1 / SHADE_GAIN);
  return { opacity: tilt / turn, transform: `scaleX(${turn ** (-1 / SHADE_CURVE)})` };
}

/** How far the swinging panel reaches left of the hinge on screen, in u. */
function panelReach(angle: number) {
  const rad = ((angle + 180) * Math.PI) / 180;
  return Math.max(MIN_REACH, (HALF_W * Math.cos(rad) * PERSPECTIVE) / (PERSPECTIVE - HALF_W * Math.sin(rad)));
}

interface FoldStageProps {
  closing: boolean;
  art: FrameArt;
  foldRef: RefObject<HTMLDivElement | null>;
  foldClipRef: RefObject<HTMLDivElement | null>;
  rootRef: RefObject<HTMLDivElement | null>;
  backingRef: RefObject<HTMLDivElement | null>;
  /** How far the unfolded phone moves over to stay inside the game window, in vh. */
  clampVh: number;
}

/**
 * The half of the phone that swings on the hinge, like the cover of a book. Its back shows the live inner screen through
 * the frame, shaded and blurred towards the outer edge; its front is the folded phone with a blurred copy of the wallpaper.
 */
export default function FoldStage({ closing, art, foldRef, foldClipRef, rootRef, backingRef, clampVh }: FoldStageProps) {
  const dispatch = useAppDispatch();
  const unfolded = useAppSelector(selectUnfolded);
  const seconds = useAnim().phoneFold.duration ?? 0;
  const blurred = useFoldFill();
  const panelRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const frontCoverRef = useRef<HTMLDivElement>(null);
  const frontShadeRef = useRef<HTMLDivElement>(null);
  const backBlurRef = useRef<HTMLDivElement>(null);
  const backShadeRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const [panel, front, back, frontCover, frontShade, backBlur, backShade, fold, foldClip, root, backing] = [
      panelRef.current,
      frontRef.current,
      backRef.current,
      frontCoverRef.current,
      frontShadeRef.current,
      backBlurRef.current,
      backShadeRef.current,
      foldRef.current,
      foldClipRef.current,
      rootRef.current,
      backingRef.current,
    ];
    if (!panel || !front || !back || !frontCover || !frontShade || !backBlur || !backShade || !fold || !foldClip || !root || !backing) return;
    const ms = seconds * 1000;
    const running: Animation[] = [];
    const play = (el: Element, frames: Keyframe[], duration: number, easing = "linear") => {
      const animation = el.animate(frames, { duration, easing, fill: "both" });
      running.push(animation);
      return animation;
    };
    const fade = (el: Element, from: number, to: number, duration: number) => play(el, [{ opacity: from }, { opacity: to }], duration).finished;
    const flip = () => flushSync(() => dispatch(toggleUnfolded()));
    const angleAt = (time: number) => (closing ? -180 + 180 * smooth(time) : -180 * smooth(time));
    const sampled = (read: (angle: number) => Keyframe) => TIMES.map((time) => ({ ...read(angleAt(time)), offset: time }));
    const moveRoot = (from: string, to: string) => (clampVh > 0 ? play(root, [{ transform: from }, { transform: to }], ms, "ease-in-out") : null);

    const swing = () => {
      const rotate = sampled((angle) => ({ transform: `rotateY(${angle}deg)` }));
      play(front, RIM_SHADE, ms, "ease-in-out");
      play(back, RIM_SHADE, ms, "ease-in-out");
      play(backing, rotate, ms);
      play(frontShade, sampled((angle) => shadeFrame(frontTilt(angle))), ms);
      play(backBlur, sampled((angle) => ({ opacity: backTilt(angle) })), ms);
      play(backShade, sampled((angle) => shadeFrame(backTilt(angle))), ms);
      return play(panel, rotate, ms);
    };

    /**
     * Cuts the still screen where the panel's edge is. An animated clip-path runs on the main thread and trails the panel's
     * compositor rotation, so a box slides under the content and the content slides back by the same amount. The clip-path
     * only swaps once while the panel is edge-on, and stays a separate animation so the transforms remain on the compositor.
     */
    const clipFold = () => {
      const px = fold.offsetWidth / (HALF_W * 2);
      const shiftAt = (time: number) => (HALF_W - panelReach(angleAt(time)) + FOLD_CLIP_MARGIN) * px;
      const [first, second] = closing ? [LEFT_HALF_UNDER_PANEL, LEFT_HALF_HIDDEN_ROUND] : [LEFT_HALF_HIDDEN_ROUND, LEFT_HALF_UNDER_PANEL];
      return [
        play(foldClip, TIMES.map((time) => ({ offset: time, transform: `translateX(${shiftAt(time)}px)` })), ms),
        play(fold, TIMES.map((time) => ({ offset: time, transform: `translateX(${-shiftAt(time)}px)` })), ms),
        play(fold, [{ offset: 0, clipPath: first }, { offset: 0.5, clipPath: first }, { offset: 0.5, clipPath: second }, { offset: 1, clipPath: second }], ms),
      ];
    };

    const unfold = async () => {
      const hinge = swing();
      await fade(frontCover, 0, 1, ms * SWAP_AT);
      flip();
      const clips = clipFold();
      clips.forEach((clip) => (clip.currentTime = ms * SWAP_AT));
      const shift = moveRoot(`translateX(${-clampVh}vh)`, "none");
      if (shift) shift.currentTime = ms * SWAP_AT;
      await hinge.finished;
      clips.forEach((clip) => clip.cancel());
    };

    const foldBack = async () => {
      const shift = moveRoot("none", `translateX(${-clampVh}vh)`);
      const clips = clipFold();
      const hinge = swing();
      await fade(frontCover, 1, 1, ms * (1 - SWAP_AT));
      flip();
      shift?.cancel();
      clips.forEach((clip) => clip.cancel());
      await Promise.all([fade(frontCover, 1, 0, REVEAL_MS), hinge.finished]);
    };

    (closing ? foldBack() : unfold()).then(() => dispatch(endFold())).catch(() => {});
    return () => running.forEach((animation) => animation.cancel());
  }, [closing, clampVh, seconds, foldRef, foldClipRef, rootRef, backingRef, dispatch]);

  return (
    <div className="pointer-events-none absolute inset-y-0" style={hingeStyle(unfolded)}>
      <div ref={panelRef} className="absolute inset-y-0 left-0" style={{ ...panelStyle(closing), "--screen-w": u(HALF_W) } as CSSProperties}>
        <div ref={frontRef} className="absolute inset-0" style={FACE}>
          <div ref={frontCoverRef} className="absolute" style={{ ...COVER, ...blurred, opacity: closing ? 1 : 0 }} />
          <div className="absolute overflow-hidden" style={COVER}>
            <div ref={frontShadeRef} className="absolute inset-0" style={SHADE_FRONT} />
          </div>
          <SideButtonArt sides={art.sides} />
          <img src={art.frame} alt="" draggable={false} className="absolute max-w-none select-none" style={FRAME_BOX} />
        </div>
        <div ref={backRef} className="absolute inset-0" style={{ ...FACE, transform: "rotateY(180deg)", clipPath: `inset(-10% ${u(-1)} -10% -10%)` }}>
          <div
            ref={backBlurRef}
            className="absolute"
            style={{ ...BACK_COVER, ...blurred, WebkitMaskImage: `linear-gradient(to left, ${FADE_FROM_HINGE})`, maskImage: `linear-gradient(to left, ${FADE_FROM_HINGE})`, opacity: 0 }}
          />
          <div className="absolute overflow-hidden" style={BACK_COVER}>
            <div ref={backShadeRef} className="absolute inset-0" style={SHADE_BACK} />
          </div>
          <SideButtonArt sides={art.sides} />
          <img src={art.frameOpen} alt="" draggable={false} className="absolute max-w-none select-none" style={FRAME_BOX_OPEN} />
        </div>
      </div>
    </div>
  );
}
