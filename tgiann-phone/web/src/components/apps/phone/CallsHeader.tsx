import { motion } from "motion/react";
import { MoreVertical } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setCallsFilter, type CallsFilter } from "@/store/callsSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import GlassButton from "@/components/GlassButton";

const FILTERS: { id: CallsFilter; label: string }[] = [
  { id: "all", label: "UI_CALLS_ALL" },
  { id: "missed", label: "UI_CALLS_MISSED" },
  { id: "voicemail", label: "UI_CALLS_VOICEMAIL" },
];

/** Top bar of the call app: All/Missed/Voicemail segmented pill + more button. */
export default function CallsHeader() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const t = useLang();
  const theme = useAppSelector((s) => s.settings.theme);
  const filter = useAppSelector((s) => s.calls.filter);
  const dark = theme === "dark";

  return (
    <>
      <div
        className="absolute left-[calc(var(--u)*16)] right-[calc(var(--u)*70)] top-[calc(var(--u)*62)] z-20 rounded-full p-[calc(var(--u)*4)]"
        style={{ background: dark ? "#1f2228" : "#ffffff" }}
      >
        <div className="relative flex w-full">
          <motion.span
            className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-[#0089ff]"
            animate={{ x: `${FILTERS.findIndex((f) => f.id === filter) * 100}%` }}
            transition={anim.callFilterSlide.transition}
          />
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => dispatch(setCallsFilter(f.id))}
              className={cn(
                "relative min-w-0 flex-1 cursor-pointer truncate rounded-full px-[calc(var(--u)*6)] py-[calc(var(--u)*6)] text-center text-[calc(var(--u)*15)] leading-[calc(var(--u)*24)] transition-colors duration-150 active:opacity-70",
                filter !== f.id && "hover:opacity-60"
              )}
              style={{ color: filter === f.id || dark ? "#ffffff" : "#1a1a1a" }}
            >
              {t(f.label)}
            </button>
          ))}
        </div>
      </div>
      <div className="absolute right-[calc(var(--u)*16)] top-[calc(var(--u)*62)] z-20">
        <GlassButton variant={dark ? "glass" : "white"}>
          <MoreVertical className="w-[calc(var(--u)*22)]" strokeWidth={2} />
        </GlassButton>
      </div>
    </>
  );
}
