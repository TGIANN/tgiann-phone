import { ChevronDown, Disc, Grid3x3, MicOff, Pause, Phone, PhoneOff, UserPlus, Video, Volume2, type LucideIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setCallAddOpen, setCallKeypad, setCallMinimized } from "@/store/activeCallSlice";
import { useLang } from "@/hooks/useLang";
import { acceptCall, declineCall, hangupCall, setCallHold, setCallMute, setCallRecording, setCallSpeaker } from "@/lib/call";
import { startVideo } from "@/lib/videoCall";
import { cn } from "@/lib/utils";
import Tooltip from "@/components/Tooltip";
import { isVideoInvite } from "@/components/call/useCallInfo";

interface ControlProps {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}

/** 60u disc + label (Figma 241:5549). */
function Control({ icon: Icon, label, active, disabled, onPress }: ControlProps) {
  return (
    <button onClick={onPress} disabled={disabled} className="flex w-[calc(var(--u)*60)] flex-col items-center gap-[calc(var(--u)*8)] disabled:opacity-40">
      <span
        className={cn(
          "flex size-[calc(var(--u)*60)] items-center justify-center rounded-full transition duration-150",
          !disabled && "cursor-pointer hover:brightness-110 active:scale-94",
          active ? "bg-white text-[#111111]" : "bg-white/15 text-white"
        )}
      >
        <Icon className="w-[calc(var(--u)*24)]" strokeWidth={1.8} />
      </span>
      <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*22)] text-white/85">{label}</span>
    </button>
  );
}

function EndButton({ size = 80 }: { size?: number }) {
  return (
    <button
      onClick={() => void hangupCall()}
      className="flex cursor-pointer items-center justify-center rounded-full bg-[#ff453a] text-white transition duration-150 hover:brightness-110 active:scale-94"
      style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})` }}
    >
      <PhoneOff className="w-[calc(var(--u)*32)]" strokeWidth={1.8} />
    </button>
  );
}

/** Voice call controls (Figma 241:5447): two rows of six actions, then
 *  keypad / end / tuck-away. Incoming rings show decline / accept instead. */
export default function CallControls() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const call = useAppSelector((s) => s.activeCall.call);
  const keypadOpen = useAppSelector((s) => s.activeCall.keypadOpen);
  const videoCalls = useAppSelector((s) => s.phone.videoCalls);
  if (!call || call.status === "ended") return null;

  // Operator message / answering machine: only hanging up is possible
  if (call.status === "failed" || call.status === "voicemail") {
    return (
      <div className="flex justify-center">
        <EndButton />
      </div>
    );
  }

  const me = call.participants?.find((p) => p.number === call.me);
  const incomingRing = call.status === "ringing" && call.direction === "incoming";
  const active = call.status === "active";
  const recordingByMe = call.recording?.by === call.me;
  const joined = (call.participants ?? []).filter((p) => p.state === "joined").length;
  const videoAllowed = videoCalls.active && joined <= videoCalls.maxParticipants;

  if (incomingRing) {
    const AcceptIcon = isVideoInvite(call) ? Video : Phone;
    return (
      <div className="flex items-center justify-between px-[calc(var(--u)*28)]">
        <button onClick={() => void declineCall()} className="flex flex-col items-center gap-[calc(var(--u)*8)]">
          <span className="flex size-[calc(var(--u)*80)] cursor-pointer items-center justify-center rounded-full bg-[#ff453a] text-white transition duration-150 hover:brightness-110 active:scale-94">
            <PhoneOff className="w-[calc(var(--u)*32)]" strokeWidth={1.8} />
          </span>
          <span className="text-[calc(var(--u)*13)] text-white/85">{lang("UI_CALL_DECLINE")}</span>
        </button>
        {call.answerBlocked ? (
          <Tooltip label={lang("UI_CALL_CANT_ANSWER")}>
            <button aria-disabled className="flex cursor-not-allowed flex-col items-center gap-[calc(var(--u)*8)] opacity-40">
              <span className="flex size-[calc(var(--u)*80)] items-center justify-center rounded-full bg-[#34c759] text-white">
                <Phone className="w-[calc(var(--u)*32)]" strokeWidth={1.8} />
              </span>
              <span className="text-[calc(var(--u)*13)] text-white/85">{lang("UI_CALL_ACCEPT")}</span>
            </button>
          </Tooltip>
        ) : (
          <button onClick={() => void acceptCall()} className="flex flex-col items-center gap-[calc(var(--u)*8)]">
            <span className="flex size-[calc(var(--u)*80)] cursor-pointer items-center justify-center rounded-full bg-[#34c759] text-white transition duration-150 hover:brightness-110 active:scale-94">
              <AcceptIcon className="w-[calc(var(--u)*32)]" strokeWidth={1.8} />
            </span>
            <span className="text-[calc(var(--u)*13)] text-white/85">{lang("UI_CALL_ACCEPT")}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[calc(var(--u)*24)] px-[calc(var(--u)*28)]">
      <div className="flex justify-between">
        <Control icon={MicOff} label={lang("UI_CALL_MUTE")} active={me?.muted} disabled={!active} onPress={() => void setCallMute(!me?.muted)} />
        <Control icon={Pause} label={lang("UI_CALL_HOLD")} active={me?.hold} disabled={!active} onPress={() => void setCallHold(!me?.hold)} />
        <Control icon={Volume2} label={lang("UI_CALL_SPEAKER")} active={me?.speaker} disabled={!active} onPress={() => void setCallSpeaker(!me?.speaker)} />
      </div>
      <div className="flex justify-between">
        <Control icon={Disc} label={recordingByMe ? lang("UI_CALL_RECORDING") : lang("UI_CALL_RECORD")} active={recordingByMe} disabled={!active} onPress={() => void setCallRecording(!recordingByMe)} />
        <Control icon={Video} label={lang("UI_CALL_VIDEO")} disabled={!active || !videoAllowed} onPress={() => void startVideo()} />
        <Control icon={UserPlus} label={lang("UI_CALL_ADD")} disabled={!active} onPress={() => dispatch(setCallAddOpen(true))} />
      </div>
      <div className="flex items-center justify-between pt-[calc(var(--u)*20)]">
        <button
          onClick={() => dispatch(setCallKeypad(!keypadOpen))}
          disabled={!active}
          className={cn(
            "flex size-[calc(var(--u)*68)] items-center justify-center rounded-full transition duration-150 disabled:opacity-40",
            active && "cursor-pointer hover:brightness-110 active:scale-94",
            keypadOpen ? "bg-white text-[#111111]" : "bg-white/15 text-white"
          )}
        >
          <Grid3x3 className="w-[calc(var(--u)*24)]" strokeWidth={1.8} />
        </button>
        <EndButton />
        <button
          onClick={() => dispatch(setCallMinimized(true))}
          className="flex size-[calc(var(--u)*68)] cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition duration-150 hover:brightness-110 active:scale-94"
        >
          <ChevronDown className="w-[calc(var(--u)*24)]" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
