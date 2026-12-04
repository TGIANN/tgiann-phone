import { useEffect, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import Tooltip from "@/components/Tooltip";
import { useBlurFx } from "@/hooks/useBlurFx";
import { NOTIF_GLASS_HOVER, notifGlass } from "@/components/notif/notifSurface";

const ARM_MS = 3000;

/** lock screen: "Notifications" label and a round ✕ (the notification glass, like the quick action buttons) that widens into "Clear All" on the first press. */
export default function NotificationClearRow({ count, onClear }: { count: number; onClear: () => void }) {
  const lang = useLang();
  const blurFx = useBlurFx();
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const id = window.setTimeout(() => setArmed(false), ARM_MS);
    return () => window.clearTimeout(id);
  }, [armed]);

  return (
    <div className="pointer-events-auto flex shrink-0 items-center justify-between px-[calc(var(--u)*4)]">
      <span className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold text-white [text-shadow:0_calc(var(--u)*1)_calc(var(--u)*4)_rgba(0,0,0,0.35)]">
        {lang("UI_NOTIF_CENTER")} <span className="font-medium text-[rgba(255,255,255,0.6)]">{count}</span>
      </span>
      <Tooltip label={lang(armed ? "UI_NOTIF_CLEAR_ALL" : "UI_NOTIF_CLEAR")} side="left">
        <motion.button
          type="button"
          layout
          aria-label={lang(armed ? "UI_NOTIF_CLEAR_ALL" : "UI_NOTIF_CLEAR")}
          onClick={() => (armed ? onClear() : setArmed(true))}
          transition={{ type: "spring", bounce: 0, duration: 0.3 }}
          style={{ "--bb-r": "calc(var(--u) * 15)" } as CSSProperties}
          className={`flex h-[calc(var(--u)*30)] min-w-[calc(var(--u)*30)] cursor-pointer items-center justify-center overflow-hidden rounded-full px-[calc(var(--u)*9)] text-white transition-colors duration-150 active:opacity-70 ${notifGlass(blurFx)} ${NOTIF_GLASS_HOVER}`}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {armed ? (
              <motion.span key="all" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[calc(var(--u)*13)] font-semibold whitespace-nowrap">
                {lang("UI_NOTIF_CLEAR_ALL")}
              </motion.span>
            ) : (
              <motion.span key="x" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex">
                <FaIcon icon={faXmark} className="size-[calc(var(--u)*12)]" />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </Tooltip>
    </div>
  );
}
