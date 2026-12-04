import { motion } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useAnim } from "@/lib/anim";
import { startVoiceRecording, stopVoiceRecording } from "@/lib/voiceRecorder";
import RecordButton from "@/components/apps/voice/RecordButton";
import VoiceWaveform from "@/components/apps/voice/VoiceWaveform";
import { useElapsed } from "@/components/apps/voice/useElapsed";
import { formatVoiceDuration } from "@/components/apps/voice/voiceUtils";

interface VoiceRecordViewProps {
  onClose: () => void;
}

/** Recording screen (Figma 36:859): ruler + waveform, running time, Cancel / record / Done. */
export default function VoiceRecordView({ onClose }: VoiceRecordViewProps) {
  const lang = useLang();
  const t = useSettingsTheme();
  const anim = useAnim();
  const recordingSince = useAppSelector((s) => s.voice.recordingSince);
  const saving = useAppSelector((s) => s.voice.saving);
  const elapsed = useElapsed(recordingSince);
  const recording = recordingSince !== null;

  const finish = () => {
    if (recording) void stopVoiceRecording(false);
    onClose();
  };

  const cancel = () => {
    if (recording) void stopVoiceRecording(true);
    onClose();
  };

  // The previous memo may still be on its way to storage; a new capture can start meanwhile
  const hint = recording ? lang("UI_VR_RECORDING") : saving ? lang("UI_VR_SAVING") : lang("UI_VR_TAP_TO_RECORD");

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <p className="absolute inset-x-0 top-[calc(var(--u)*68)] text-center text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-semibold" style={{ color: t.text }}>
        {lang("UI_VR_TITLE")}
      </p>

      <div className="absolute left-0 top-[calc(var(--u)*128)]">
        <VoiceWaveform recordingSince={recordingSince} />
      </div>

      <p className="absolute inset-x-0 top-[calc(var(--u)*578)] text-center text-[calc(var(--u)*28)] leading-[calc(var(--u)*34)] font-medium tabular-nums" style={{ color: t.text }}>
        {formatVoiceDuration(elapsed)}
      </p>
      <motion.p
        key={hint}
        {...anim.crossfade}
        className="absolute inset-x-0 top-[calc(var(--u)*622)] flex items-center justify-center gap-[calc(var(--u)*6)] text-center text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]"
        style={{ color: t.muted }}
      >
        {recording && <motion.span {...anim.recPulse} className="block size-[calc(var(--u)*8)] rounded-full bg-[#fd5068]" />}
        {hint}
      </motion.p>

      <div className="absolute inset-x-0 bottom-[calc(var(--u)*44)] flex items-center justify-center gap-[calc(var(--u)*48)]">
        <button
          onClick={cancel}
          className="w-[calc(var(--u)*48)] cursor-pointer text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] transition duration-150 hover:opacity-70 active:opacity-50 disabled:cursor-default disabled:opacity-40"
          style={{ color: t.text }}
        >
          {lang("UI_CANCEL")}
        </button>
        <RecordButton recording={recording} onPress={() => (recording ? finish() : void startVoiceRecording())} />
        <button
          onClick={finish}
          className="w-[calc(var(--u)*48)] cursor-pointer text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] transition duration-150 hover:opacity-70 active:opacity-50 disabled:cursor-default disabled:opacity-40"
          style={{ color: t.text }}
        >
          {lang("UI_DONE")}
        </button>
      </div>
    </div>
  );
}
