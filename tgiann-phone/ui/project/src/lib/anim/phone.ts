import type { AnimTools, AnimPreset } from "@/lib/anim/factory";

export function phonePresets({ glide, springD }: AnimTools) {
  return {
    /** Phone slides between the pocket, the peek strip and its rest position (Phone.tsx supplies the px offsets as a transform). */
    phoneToggle: {
      transition: glide(0.36, 0.15, 0.25),
    },
    /** Hold-to-look hint under the pulse: drops in while the key is held, rises back out on release. */
    lookHoldHint: {
      initial: { opacity: 0, y: "calc(var(--u) * -8)", scale: 0.96 },
      animate: { opacity: 1, y: "calc(var(--u) * 0)", scale: 1 },
      exit: {
        opacity: 0,
        y: "calc(var(--u) * -8)",
        scale: 0.96,
        transition: springD(0.3, 0, 0.14),
      },
      transition: springD(0.35, 0, 0.18),
    },
  } satisfies Record<string, AnimPreset>;
}
