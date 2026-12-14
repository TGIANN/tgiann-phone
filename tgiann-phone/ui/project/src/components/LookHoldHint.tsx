import { AnimatePresence, motion } from "motion/react";
import { Eye } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";

/** Shown while the hold-to-look key is down: the mouse turns the game camera until it is released. */
export default function LookHoldHint() {
  const active = useAppSelector((s) => s.phone.lookHold);
  const anim = useAnim();
  const lang = useLang();

  return (
    <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--u)*62)] z-50 flex justify-center">
      <AnimatePresence initial={false}>
        {active && (
          <motion.div
            {...anim.lookHoldHint}
            className="flex items-center gap-[calc(var(--u)*6)] rounded-full px-[calc(var(--u)*12)] py-[calc(var(--u)*6)] text-[calc(var(--u)*13)] font-semibold text-white"
            style={{ background: "rgba(18,18,22,0.92)", boxShadow: "0 calc(var(--u) * 4) calc(var(--u) * 14) rgba(0,0,0,0.35)" }}
          >
            <Eye className="w-[calc(var(--u)*15)]" strokeWidth={2.2} />
            <span>{lang("UI_LOOK_HOLD_HINT")}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
