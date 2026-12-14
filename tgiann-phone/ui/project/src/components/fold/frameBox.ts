import type { CSSProperties } from "react";
import { u } from "@/components/pulseGeometry";

/** Frame image around the screen box. The unfolded one is 2820px wide with the same 120px margins and px per u. */
export const FRAME_BOX: CSSProperties = { left: "-9.302%", top: "-4.292%", width: "118.605%", height: "108.584%" };
export const FRAME_BOX_OPEN: CSSProperties = { left: "calc(var(--u) * -36.279)", top: "-4.292%", width: "calc(var(--u) * 852.558)", height: "108.584%" };

export const HALF_W = 390;
export const PERSPECTIVE = 3200;
export const FACE: CSSProperties = { WebkitBackfaceVisibility: "hidden", backfaceVisibility: "hidden" };

const COVER_R = "calc(var(--screen-r) + var(--u) * 2)";
export const COVER: CSSProperties = { inset: u(-2), borderRadius: COVER_R };
/** The inner screen is straight along the hinge. */
export const BACK_COVER: CSSProperties = { inset: u(-2), borderRadius: `${COVER_R} 0 0 ${COVER_R}` };

/** Room for the frame and side buttons around the phone while the sliding box clips it, in u. */
export const FOLD_CLIP_MARGIN = 80;
export const foldClipBox = (folding: boolean): CSSProperties => (folding ? { inset: u(-FOLD_CLIP_MARGIN), overflow: "hidden" } : { inset: 0 });
export const foldContentBox = (folding: boolean): CSSProperties => ({ inset: folding ? u(FOLD_CLIP_MARGIN) : 0 });

export const hingeStyle = (unfolded: boolean): CSSProperties => ({ left: unfolded ? u(HALF_W) : 0, width: 0, perspective: u(PERSPECTIVE) });

export const panelStyle = (closing: boolean): CSSProperties => ({
  width: u(HALF_W),
  transformOrigin: "0 50%",
  transformStyle: "preserve-3d",
  transform: closing ? "rotateY(-180deg)" : "none",
});
