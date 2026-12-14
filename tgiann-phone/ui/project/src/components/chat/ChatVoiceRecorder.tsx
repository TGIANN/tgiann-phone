import { motion } from "motion/react";
import { Loader2, Send, X } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useElapsed } from "@/components/apps/voice/useElapsed";
import { formatVoicePosition } from "@/components/apps/voice/voiceUtils";
import type { ChatVoiceRecorder as Recorder } from "@/components/chat/useChatVoiceRecorder";
import { useChatTheme } from "@/components/chat/useChatTheme";
import Tooltip from "@/components/Tooltip";

interface ChatVoiceRecorderProps {
  recorder: Recorder;
}

/** Replaces the compose pill while a voice message records: pulsing dot,
 *  running time, cancel on the left, send on the right. */
export default function ChatVoiceRecorder({ recorder }: ChatVoiceRecorderProps) {
  const lang = useLang();
  const anim = useAnim();
  const elapsed = useElapsed(recorder.since);
  const sending = recorder.sending;
  const { colors, shape, input } = useChatTheme();
  const u = (n: number) => `calc(var(--u) * ${n})`;

  return (
    <div className="flex items-center gap-[calc(var(--u)*16)]" style={{ paddingLeft: u(input.barPadX), paddingRight: u(input.barPadX), paddingTop: u(input.barPadTop) }}>
      <div className="flex min-w-0 flex-1 items-center gap-[calc(var(--u)*10)] px-[calc(var(--u)*12)]" style={{ height: u(input.fieldHeight), borderRadius: u(shape.inputRadius), background: colors.inputBg }}>
        <Tooltip label={lang("UI_CANCEL")}>
        <button
          onClick={recorder.cancel}
          disabled={sending}
          className="flex size-[calc(var(--u)*28)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-60 active:scale-90 disabled:opacity-40"
          style={{ color: colors.inputIcon }}
        >
          <X className="w-[calc(var(--u)*18)]" strokeWidth={2.2} />
        </button>
        </Tooltip>
        {sending ? (
          <Loader2 className="w-[calc(var(--u)*16)] shrink-0 animate-spin text-[#fd5068]" strokeWidth={2.4} />
        ) : (
          <motion.span {...anim.recPulse} className="block size-[calc(var(--u)*10)] shrink-0 rounded-full bg-[#fd5068]" />
        )}
        <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: colors.inputText }}>
          {sending ? lang("UI_MSG_REC_SENDING") : lang("UI_MSG_RECORDING")}
        </span>
        <span className="shrink-0 text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] tabular-nums" style={{ color: colors.inputIcon }}>
          {formatVoicePosition(elapsed, 0)}
        </span>
      </div>
      <Tooltip label={lang("UI_MSG_SEND")}>
      <button
        onClick={recorder.finish}
        disabled={sending}
        className="flex shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-110 active:scale-94 disabled:opacity-60"
        style={{ width: u(input.sendSize), height: u(input.sendSize), background: colors.sendBg, color: colors.sendIcon }}
      >
        <Send style={{ width: u(Math.min(22, input.sendSize * 0.5)) }} strokeWidth={1.8} />
      </button>
      </Tooltip>
    </div>
  );
}
