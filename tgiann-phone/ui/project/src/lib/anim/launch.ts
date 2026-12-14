import type { AnimTools, AnimPreset } from "@/lib/anim/factory";
import type { LaunchFade, LaunchSpring } from "@/components/launchMotion";

export function launchPresets({ dur, glide }: AnimTools) {
  const full = dur(1) === 1;
  const reducedFade: LaunchFade = { duration: dur(0.3) };
  return {
    /**
     * App window zoom, run on the compositor by LaunchMotion (spring sampled into WAAPI keyframes).
     * Full level zooms from the tapped icon (or an icon-sized box at the screen center);
     * reduced crossfades the full-screen splash in place; off is instant.
     */
    appLaunch: {
      zoomFromIcon: { enabled: full },
      iconOpen: { response: 0.45, bounce: 0.04 } satisfies LaunchSpring,
      iconClose: { response: 0.4, bounce: 0 } satisfies LaunchSpring,
      fadeOpen: reducedFade,
      fadeClose: reducedFade,
      /** Icon-sized box the zoom starts from and returns to when no icon rect is known; it fades in and out quickly on that path. */
      centerIcon: { size: 60 },
      centerFadeIn: { duration: dur(0.1) } satisfies LaunchFade,
      centerFadeOut: {
        duration: dur(0.18),
        delay: dur(0.14),
      } satisfies LaunchFade,
      /**
       * Splash painted as the app icon while the window grows. The glyph box ends at `glyphEnd`
       * units. The app mounts under it at once and fades in after it painted and `revealDelay`
       * passed; on close it fades out first so the logo is back while the window shrinks.
       * An app still loading holds the splash up to `holdMax`.
       */
      splash: {
        glyphEnd: 150,
        revealDelay: { seconds: dur(0.26) },
        reveal: { duration: dur(0.22) },
        conceal: { duration: dur(0.16) },
        holdMax: { seconds: 3 },
      },
      /** Home behind an open app: transform-only scale plus the sibling dim, compositor tweens on the window's springs. */
      cover: {
        homeScale: 0.92,
        dim: 0.3,
        open: glide(0.45, 0.05, 0.3),
        close: glide(0.4, 0, 0.3),
      },
      /** Old app held under a new app opened on top of it, then removed. */
      swapHold: { seconds: dur(0.4) },
    },
  } satisfies Record<string, AnimPreset | Record<string, object>>;
}
