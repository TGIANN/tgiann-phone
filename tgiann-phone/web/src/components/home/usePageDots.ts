import { useEffect, useRef, useState } from "react";
import { DOTS_HOLD_MS } from "@/components/home/homeTuning";

/** Page dots replace "Search" in the pill while paging and for a moment after it settles. */
export function usePageDots() {
  const [visible, setVisible] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const show = () => {
    window.clearTimeout(timer.current);
    setVisible(true);
  };

  const release = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setVisible(false), DOTS_HOLD_MS);
  };

  return { visible, show, release };
}
