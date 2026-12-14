import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openApp } from "@/store/phoneSlice";
import { setRecorderOpen } from "@/store/voiceSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { isVoiceTalking, subscribeVoiceTalking } from "@/lib/voiceLevel";
import { stopVoiceRecording } from "@/lib/voiceRecorder";
import { useElapsed } from "@/components/apps/voice/useElapsed";
import { formatVoicePosition } from "@/components/apps/voice/voiceUtils";
import { u } from "@/components/pulseGeometry";
import { PULSE_RED, PULSE_RED_DEEP, PulseStopButton } from "@/components/pulse/pulseUi";

const BAR_HEIGHTS = [25, 20, 16, 20, 25, 20, 14, 10, 16, 22, 27, 15, 19];
const DOTS = 11;

function useTalking() {
  const [talking, setTalking] = useState(isVoiceTalking);
  useEffect(() => subscribeVoiceTalking(setTalking), []);
  return talking;
}

/** Voice memo opened from the ears: level bars, running time and a stop button. Tapping the bars opens the recorder. */
export default function VoiceExpanded() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const since = useAppSelector((s) => s.voice.recordingSince);
  const elapsed = useElapsed(since);
  const talking = useTalking();

  const openRecorder = () => {
    dispatch(openApp("voice"));
    dispatch(setRecorderOpen(true));
  };

  return (
    <div className="absolute inset-0 flex items-center gap-[calc(var(--u)*12)] p-[calc(var(--u)*24)]">
      <div className="flex min-w-0 flex-1 cursor-pointer items-center gap-[calc(var(--u)*12)]" onClick={openRecorder}>
        <div aria-hidden className="flex h-[calc(var(--u)*44)] shrink-0 items-center gap-[calc(var(--u)*2)]">
          {BAR_HEIGHTS.map((height, i) => (
            <motion.span
              key={i}
              {...anim.pulseLevelBar(i, talking)}
              className="w-[calc(var(--u)*3)] shrink-0 rounded-[calc(var(--u)*4)]"
              style={{ height: u(height), background: PULSE_RED }}
            />
          ))}
          <span className="h-[calc(var(--u)*12)] w-[calc(var(--u)*3)] shrink-0 rounded-[calc(var(--u)*4)] opacity-40" style={{ background: PULSE_RED }} />
          {Array.from({ length: DOTS }, (_, i) => (
            <span key={i} className="size-[calc(var(--u)*3)] shrink-0 rounded-full bg-[#fef2f2] opacity-40" />
          ))}
        </div>
        <span className="min-w-0 flex-1 text-right text-[calc(var(--u)*17)] tabular-nums" style={{ color: PULSE_RED_DEEP }}>
          {formatVoicePosition(elapsed, elapsed)}
        </span>
      </div>
      <PulseStopButton label={lang("UI_VR_STOP")} onPress={() => void stopVoiceRecording(false)} />
    </div>
  );
}
