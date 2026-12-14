import { useLayoutEffect, useRef, useState } from "react";
import type { PhoneNotification } from "@/store/notifSlice";
import { calendarNotifInfo } from "@/components/notif/calendarNotif";

/** Counts the banner message's wrapped lines (1-2) before the shape opens: the banner height depends on it.
 *  The hidden measurer must use the text column width (PULSE_TEXT_W) and the message type (12/16). */
export function useBannerLines(banner: PhoneNotification | null) {
  const measureRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState(0);

  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!banner?.message || !el) {
      setLines(0);
      return;
    }
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 1;
    setLines(Math.max(1, Math.min(2, Math.round(el.scrollHeight / lineHeight))));
  }, [banner]);

  const calendar = banner ? calendarNotifInfo(banner) : null;
  return { measureRef, lines: calendar ? (calendar.location ? 2 : 1) : lines };
}
