import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useSocialTheme } from "@/components/social/socialTheme";
import { cn } from "@/lib/utils";

interface AuthNoticeProps {
  /** Wins over everything else, read out as an alert. */
  error?: string | null;
  /** Good news (code sent). */
  info?: string | null;
  hint?: string | null;
  className?: string;
}

/** One line under a form that swaps between the hint, a success note and an error. */
export default function AuthNotice({ error, info, hint, className }: AuthNoticeProps) {
  const t = useSocialTheme();
  const anim = useAnim();
  const text = error ?? info ?? hint ?? null;
  const tone = error ? "error" : info ? "info" : "hint";
  const color = tone === "error" ? t.danger : tone === "info" ? t.accent : t.muted;
  const Icon = tone === "error" ? CircleAlert : tone === "info" ? CircleCheck : null;

  return (
    <div className={cn("flex min-h-[calc(var(--u)*36)] flex-col justify-center px-[calc(var(--u)*4)]", className)}>
      <AnimatePresence initial={false} mode="wait">
        {text && (
          <motion.p
            key={`${tone}:${text}`}
            {...anim.setupHint}
            role={tone === "error" ? "alert" : "status"}
            className={cn("flex items-start gap-[calc(var(--u)*6)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] text-pretty", tone !== "hint" && "font-medium")}
            style={{ color }}
          >
            {Icon && <Icon className="mt-[calc(var(--u)*1.5)] size-[calc(var(--u)*15)] shrink-0" strokeWidth={2.2} />}
            {text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
