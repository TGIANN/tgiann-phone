import { useLayoutEffect, useRef, useState } from "react";

const SCREEN_U = 844;

/** Height of a pinned banner in u (the chat root spans the 844u screen), kept live with a ResizeObserver; 0 without a banner. */
export function useBannerInset(active: boolean) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const [inset, setInset] = useState(0);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const banner = bannerRef.current;
    if (!active || !root || !banner) {
      setInset(0);
      return;
    }
    const measure = () => {
      const u = root.offsetHeight / SCREEN_U;
      setInset(u > 0 ? Math.ceil(banner.offsetHeight / u) : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(banner);
    observer.observe(root);
    return () => observer.disconnect();
  }, [active]);

  return { rootRef, bannerRef, inset };
}
