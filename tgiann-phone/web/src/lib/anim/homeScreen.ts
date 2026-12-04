import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

export function homeScreenPresets({ springD, springV, tween }: AnimTools) {
  return {
    /** Home screen transitions driven through animate() on motion values. */
    homeFx: {
      /** Page snap after a swipe; keeps the release velocity. */
      pagerSnap: springV(0.4, 0, 0.25),
      /** Icon lift under the pointer (drag start, context menu). */
      lift: springD(0.25, 0.2, 0.15),
      /** Dragged icon settling into its slot. */
      drop: springD(0.3, 0.15, 0.18),
      /** Neighbours making room while an icon hovers. */
      reflow: springD(0.35, 0.15, 0.2),
      /** Folder panel zooming out of / back into its icon. */
      folder: springD(0.42, 0.1, 0.22),
      /** Folder-create plate and hover scale on a target icon. */
      hover: springD(0.3, 0, 0.15),
    },
    /** Edit / Done capsules in the status bar row. */
    homeEditCapsule: {
      initial: { opacity: 0, scale: 0.9 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.9 },
      transition: springD(0.3, 0, 0.18),
    },
    /** App icon notification badge appearing / leaving. */
    homeBadge: {
      initial: { opacity: 0, scale: 0.6 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.6, transition: tween(0.15) },
      transition: springD(0.32, 0.3, 0.18),
    },
    /** Badge count changing while it is shown. */
    homeBadgeBump: {
      initial: { scale: 0.6 },
      animate: { scale: 1 },
      transition: springD(0.32, 0.3, 0.18),
    },
    /** Customize sheet: the style thumb sliding between options, the variant / color rows fading in place, and the card sliding to fit its rows. */
    homeCustomize: {
      thumb: springD(0.35, 0, 0.18),
      reveal: tween(0.2),
      fit: springD(0.42, 0, 0.2),
    },
    /** Dim behind a long-press menu. */
    homeMenuDim: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: tween(0.2),
    },
  } satisfies Record<string, AnimPreset | Record<string, object>>;
}
