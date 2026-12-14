import { useCallback, useLayoutEffect, useRef } from "react";
import { useBlurFx } from "@/hooks/useBlurFx";
import { mountGlass } from "@/components/glass/glassRuntime";

export interface TgiGlassOptions {
  /** Blur radius: a number is in phone units (u), a string is any CSS length. */
  blur?: number | string;
  /** Displacement strength in px (negative = convex lens); the glass config when left out. */
  scale?: number;
  /** Extra displacement per color channel; the quality decides when left out. */
  chroma?: number;
  /** Corner radius in px; read from the computed style when left out. */
  radius?: number;
  /** false = no backdrop at all (the phone's blur setting also turns it off). */
  enabled?: boolean;
  /** Bright / dark rim light along the edge (CSS only, free). */
  rim?: boolean;
}

/** TGI Glass on an element you do not render yourself (menu content, popover card): returns its ref callback. */
export function useTgiGlass({ blur = 12, scale, chroma, radius, enabled = true, rim = false }: TgiGlassOptions) {
  const blurFx = useBlurFx();
  const handle = useRef<ReturnType<typeof mountGlass> | null>(null);
  const options = {
    blur: typeof blur === "number" ? `calc(var(--u) * ${blur})` : blur,
    scale,
    chroma,
    radius,
    enabled: enabled && blurFx,
    rim: rim && blurFx,
  };
  const latest = useRef(options);

  useLayoutEffect(() => {
    latest.current = options;
    handle.current?.update(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.blur, options.scale, options.chroma, options.radius, options.enabled, options.rim]);

  return useCallback((el: HTMLElement | null) => {
    handle.current?.unmount();
    handle.current = el ? mountGlass(el, latest.current) : null;
  }, []);
}
