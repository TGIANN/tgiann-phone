import { useLayoutEffect } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { STORE_BLUE, STORE_PILL, useStoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import { useInstallFlow, useInstallState, useStoreActions, type InstallProgress } from "@/components/apps/appmarket/useStoreActions";
import type { PhoneAppEntry } from "@/types/apps";

interface InstallButtonProps {
  app: PhoneAppEntry;
  /** "pill": compact list button. "wide": full-width detail button. */
  variant?: "pill" | "wide";
  className?: string;
}

const LOOK = {
  pill: { root: "h-[calc(var(--u)*28)] min-w-[calc(var(--u)*60)] px-[calc(var(--u)*12)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]", bg: STORE_PILL },
  wide: { root: "h-[calc(var(--u)*38)] w-full px-[calc(var(--u)*12)] text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)]", bg: STORE_BLUE },
};

/** Install / price / download progress / Open, one control for every store surface. Installed apps get the
 *  quiet grey Open pill with blue text (App Market), apps to get the solid blue one. */
export default function InstallButton({ app, variant = "pill", className }: InstallButtonProps) {
  const lang = useLang();
  const state = useInstallState(app);
  const progress = useInstallFlow().progress[app.id];
  const actions = useStoreActions();
  const look = LOOK[variant];
  const theme = useStoreTheme();
  const installed = state === "open";
  const label = state === "open" ? lang("UI_APPMARKET_OPEN") : state === "buy" ? formatMoney(app.price) : state === "progress" ? lang("UI_APPMARKET_INSTALLING") : lang("UI_APPMARKET_INSTALL");

  return (
    <button
      type="button"
      disabled={state === "progress"}
      aria-label={state === "progress" ? lang("UI_APPMARKET_INSTALLING") : label}
      onClick={(e) => {
        e.stopPropagation();
        actions.get(app);
      }}
      className={cn(
        "relative flex shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full font-medium whitespace-nowrap text-white transition duration-150 hover:opacity-90 active:scale-96 disabled:cursor-default",
        look.root,
        className
      )}
      style={{
        background: state === "progress" ? "rgba(0,137,255,0.25)" : installed ? (theme.dark ? "rgba(118,118,128,0.24)" : "#eef0f4") : look.bg,
        color: installed ? (theme.dark ? "#3ea0ff" : STORE_BLUE) : variant === "wide" ? "rgba(255,255,255,0.9)" : "#ffffff",
        fontWeight: installed ? 600 : undefined,
      }}
    >
      {progress && <ProgressFill key={progress.startedAt} progress={progress} color={look.bg} />}
      <span className="relative tabular-nums">{label}</span>
    </button>
  );
}

/** Fake download bar: fills over the install's duration, picking up where it is when the button remounts. */
function ProgressFill({ progress, color }: { progress: InstallProgress; color: string }) {
  const scale = useMotionValue(0);
  useLayoutEffect(() => {
    const elapsed = Date.now() - progress.startedAt;
    scale.set(Math.min(1, elapsed / progress.duration));
    const controls = animate(scale, 1, { duration: Math.max(0, progress.duration - elapsed) / 1000, ease: [0.3, 0, 0.4, 1] });
    return () => controls.stop();
  }, [progress, scale]);
  return <motion.span aria-hidden className="absolute inset-0 origin-left" style={{ scaleX: scale, background: color }} />;
}
