import { useEffect } from "react";
import { motion } from "motion/react";
import { faPaperPlane, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import Sheet from "@/components/Sheet";
import Tooltip from "@/components/Tooltip";
import { FaIcon } from "@/components/ui/FaIcon";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useElapsed } from "@/components/apps/voice/useElapsed";
import { formatVoicePosition } from "@/components/apps/voice/voiceUtils";
import { useChatVoiceRecorder } from "@/components/chat/useChatVoiceRecorder";
import type { ChatAttachment } from "@/types/phone";

const REC = "#fd5068";
const ACCENT = "#0089ff";

/** Records from the moment it mounts; leaving it unmounted drops the capture. */
function Recorder({ onDone, onCancel }: { onDone: (attachment: ChatAttachment) => void; onCancel: () => void }) {
  const lang = useLang();
  const anim = useAnim();
  const t = useSettingsTheme();
  const recorder = useChatVoiceRecorder(onDone);
  const elapsed = useElapsed(recorder.since);
  const { start } = recorder;

  useEffect(() => {
    start();
    // Starts once per sheet
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col items-center gap-[calc(var(--u)*18)] px-[calc(var(--u)*24)] pt-[calc(var(--u)*70)]">
      <div className="flex items-center gap-[calc(var(--u)*10)]">
        <motion.span {...anim.recPulse} className="block size-[calc(var(--u)*12)] rounded-full" style={{ background: REC }} />
        <span className="text-[calc(var(--u)*40)] leading-none font-light tabular-nums" style={{ color: t.text }}>
          {formatVoicePosition(elapsed, 0)}
        </span>
      </div>
      <p className="text-[calc(var(--u)*14)]" style={{ color: t.muted }}>
        {lang(recorder.sending ? "UI_MSG_REC_SENDING" : "UI_MSG_RECORDING")}
      </p>
      <div className="flex items-center gap-[calc(var(--u)*28)]">
        <Tooltip label={lang("UI_CANCEL")}>
          <button
            type="button"
            aria-label={lang("UI_CANCEL")}
            disabled={recorder.sending}
            onClick={() => {
              recorder.cancel();
              onCancel();
            }}
            className="flex size-[calc(var(--u)*56)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-110 active:scale-92 disabled:opacity-40"
            style={{ background: t.card, color: t.text }}
          >
            <FaIcon icon={faXmark} className="size-[calc(var(--u)*20)]" />
          </button>
        </Tooltip>
        <Tooltip label={lang("UI_MSG_SEND")}>
          <button
            type="button"
            aria-label={lang("UI_MSG_SEND")}
            disabled={recorder.sending || recorder.since === null}
            onClick={recorder.finish}
            className="flex size-[calc(var(--u)*56)] cursor-pointer items-center justify-center rounded-full text-white transition duration-150 hover:brightness-110 active:scale-92 disabled:opacity-40"
            style={{ background: ACCENT }}
          >
            <FaIcon icon={faPaperPlane} className="size-[calc(var(--u)*19)]" />
          </button>
        </Tooltip>
      </div>
    </div>
  );
}

/** Voice message for chat apps in frames: records with the phone's capture, X drops it, send hands back the card. */
export default function VoiceRecordSheet({ open, onDone, onCancel }: { open: boolean; onDone: (attachment: ChatAttachment) => void; onCancel: () => void }) {
  const lang = useLang();
  return (
    <Sheet open={open} onClose={onCancel} title={lang("UI_MSG_VOICE_MESSAGE")} height={300} draggable={false}>
      {open && <Recorder onDone={onDone} onCancel={onCancel} />}
    </Sheet>
  );
}
