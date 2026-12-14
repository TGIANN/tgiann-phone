import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Check, Loader2, Pause, Play } from "lucide-react";
import type { VoiceMemo } from "@/store/voiceSlice";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useVoicePlayer } from "@/hooks/useVoicePlayer";
import { seekVoice, toggleVoice } from "@/lib/voicePlayer";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import { VOICE_RED } from "@/components/apps/voice/RecordButton";
import VoiceProgress from "@/components/apps/voice/VoiceProgress";
import {
  formatVoiceClock,
  formatVoiceDate,
  formatVoiceDuration,
  memoKey,
} from "@/components/apps/voice/voiceUtils";

interface VoiceRowProps {
  memo: VoiceMemo;
  selecting: boolean;
  selected: boolean;
  onPress: () => void;
  onPointerDown: () => void;
  onPointerUp: () => void;
  /** Per-card "…" menu, sits left of the play disc. */
  menu?: ReactNode;
}

/** Recording card (Figma 36:1105): name, length / date / time and the play disc.
 *  The loaded clip grows a seek row under the meta line (36:1292). */
export default function VoiceRow({
  memo,
  selecting,
  selected,
  onPress,
  onPointerDown,
  onPointerUp,
  menu,
}: VoiceRowProps) {
  const t = useSettingsTheme();
  const anim = useAnim();
  const player = useVoicePlayer(memoKey(memo.id));
  const active = player.status !== "idle";
  const playing = player.status === "playing";
  const loading = player.status === "loading";

  return (
    <div
      onClick={onPress}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      className="w-full cursor-pointer select-none rounded-[calc(var(--u)*12)] px-[calc(var(--u)*12)] py-[calc(var(--u)*12)] text-left transition duration-150 active:opacity-80"
      style={{
        background: t.card,
        boxShadow: "0 calc(var(--u)*4) calc(var(--u)*12) rgba(0,0,0,0.04)",
      }}
    >
      <div className="flex items-center gap-[calc(var(--u)*8)]">
        <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*2)]">
          <span
            className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium"
            style={{ color: active ? VOICE_RED : t.text }}
          >
            {memo.name}
          </span>
          <span
            className="flex gap-[calc(var(--u)*12)] whitespace-nowrap text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] tabular-nums"
            style={{ color: t.muted }}
          >
            <span>{formatVoiceDuration(memo.duration)}</span>
            <span>{formatVoiceDate(memo.createdAt)}</span>
            <span>{formatVoiceClock(memo.createdAt)}</span>
          </span>
        </div>
        {selecting ? (
          <motion.span
            {...anim.checkPop}
            className={cn(
              "flex size-[calc(var(--u)*22)] shrink-0 items-center justify-center rounded-[calc(var(--u)*6)] border-[calc(var(--u)*1.5)]",
              selected
                ? "border-[#0089ff] bg-[#0089ff]"
                : "border-[rgba(128,128,128,0.55)]",
            )}
          >
            {selected && (
              <Check
                className="w-[calc(var(--u)*14)] text-white"
                strokeWidth={3}
              />
            )}
          </motion.span>
        ) : (
          <>
            {menu}
            <button
              onClick={(e) => {
                e.stopPropagation();
                void toggleVoice(memoKey(memo.id), memo.url, memo.duration);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="flex size-[calc(var(--u)*44)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-110 active:scale-92"
              style={{ background: t.text, color: t.card }}
            >
              {loading ? (
                <Loader2
                  className="w-[calc(var(--u)*20)] animate-spin"
                  strokeWidth={2.4}
                />
              ) : playing ? (
                <Pause
                  className="w-[calc(var(--u)*18)] fill-current"
                  strokeWidth={0}
                />
              ) : (
                <Play
                  className="ml-[calc(var(--u)*3)] w-[calc(var(--u)*18)] fill-current"
                  strokeWidth={0}
                />
              )}
            </button>
          </>
        )}
      </div>
      {active && !selecting && (
        <div className="mt-[calc(var(--u)*10)]">
          <VoiceProgress
            positionMs={player.positionMs}
            durationMs={player.durationMs || memo.duration}
            onSeek={seekVoice}
          />
        </div>
      )}
    </div>
  );
}
