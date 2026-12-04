import { useAppSelector } from "@/app/hooks";

/** True while frosted-glass blur is enabled in display settings. */
export function useBlurFx() {
  return useAppSelector((s) => s.settings.blurEffects);
}
