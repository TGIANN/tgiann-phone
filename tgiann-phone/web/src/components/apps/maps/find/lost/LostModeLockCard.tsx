import { motion } from "motion/react";
import { Lock, Phone } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { startCall } from "@/lib/call";
import { formatPhoneNumber } from "@/lib/format";

interface LostModeLockCardProps {
  lost: { message: string; number?: string };
  /** Placement; defaults to the regular lock screen slot. */
  className?: string;
}

/** Lock screen in Lost Mode: the owner's message and a button that calls their number (notifications stay hidden). */
export default function LostModeLockCard({ lost, className = "absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*290)]" }: LostModeLockCardProps) {
  const lang = useLang();
  const anim = useAnim();

  return (
    <motion.div
      {...anim.fade}
      className={`${className} flex flex-col items-center rounded-[calc(var(--u)*26)] px-[calc(var(--u)*20)] pt-[calc(var(--u)*22)] pb-[calc(var(--u)*18)] text-center`}
      style={{ background: "rgba(16,18,22,0.72)", boxShadow: "0 calc(var(--u)*12) calc(var(--u)*32) rgba(0,0,0,0.3)" }}
    >
      <span className="flex size-[calc(var(--u)*46)] items-center justify-center rounded-full" style={{ background: "rgba(255,69,58,0.2)", color: "#ff6961" }}>
        <Lock className="w-[calc(var(--u)*22)]" strokeWidth={2.2} />
      </span>
      <p className="mt-[calc(var(--u)*12)] text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-semibold text-white">{lang("UI_MAPS_LOST_LOCK_TITLE")}</p>
      <p className="mt-[calc(var(--u)*8)] max-h-[calc(var(--u)*120)] overflow-hidden text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)] break-words text-[rgba(255,255,255,0.85)]">{lost.message}</p>
      {lost.number && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => void startCall(lost.number as string)}
          className="mt-[calc(var(--u)*16)] flex h-[calc(var(--u)*44)] w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full bg-[#34c759] text-[calc(var(--u)*15)] font-semibold text-white outline-none transition duration-150 hover:brightness-110 active:scale-97"
        >
          <Phone className="w-[calc(var(--u)*17)] fill-current" strokeWidth={0} />
          {lang("UI_MAPS_LOST_CALL", formatPhoneNumber(lost.number))}
        </button>
      )}
    </motion.div>
  );
}
