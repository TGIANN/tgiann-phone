import { Maximize2, MicOff, Pause, PhoneOff, Video, Volume2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setCallMinimized } from "@/store/activeCallSlice";
import { useLang } from "@/hooks/useLang";
import { hangupCall, setCallHold, setCallMute, setCallSpeaker } from "@/lib/call";
import { startVideo } from "@/lib/videoCall";
import Avatar from "@/components/Avatar";
import { otherOf, useCallAvatar, useCallElapsed, useCallName, useCallStatusLine, withCallNumber } from "@/components/call/useCallInfo";
import { PULSE_LEAD, u } from "@/components/pulseGeometry";
import { PULSE_SUBTITLE, PULSE_TITLE, PulseRoundButton } from "@/components/pulse/pulseUi";
import type { PhoneCallView } from "@/types/phone";

const ICON = "size-[calc(var(--u)*22)]";

/** Live call opened from the ears: caller row (tap opens the call screen) and the in-call controls. */
export default function CallExpanded({ call }: { call: PhoneCallView }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const videoCalls = useAppSelector((s) => s.phone.videoCalls);
  const other = otherOf(call);
  const name = useCallName(other, call);
  const avatar = useCallAvatar(other);
  const elapsed = useCallElapsed();
  const status = useCallStatusLine(call, elapsed);
  const me = call.participants?.find((p) => p.number === call.me);
  const active = call.status === "active";
  const joined = (call.participants ?? []).filter((p) => p.state === "joined").length;
  const videoAllowed = videoCalls.active && joined <= videoCalls.maxParticipants;
  const openCall = () => dispatch(setCallMinimized(false));

  return (
    <div className="absolute inset-0 flex flex-col gap-[calc(var(--u)*12)] p-[calc(var(--u)*24)]">
      <div className="flex cursor-pointer items-center gap-[calc(var(--u)*8)]" style={{ height: u(PULSE_LEAD) }} onClick={openCall}>
        <Avatar src={avatar} name={name} initialSize={18} className="size-[calc(var(--u)*48)] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className={PULSE_TITLE}>{name}</p>
          <p className={`${PULSE_SUBTITLE} tabular-nums`}>{withCallNumber(other, name, status)}</p>
        </div>
        <Maximize2 aria-label={lang("UI_CALL_SHOW")} className="size-[calc(var(--u)*20)] shrink-0 text-white" strokeWidth={1.8} />
      </div>
      <div className="flex items-center justify-between">
        <PulseRoundButton label={lang("UI_CALL_SPEAKER")} tone={me?.speaker ? "light" : "dark"} disabled={!active} onPress={() => void setCallSpeaker(!me?.speaker)}>
          <Volume2 className={ICON} strokeWidth={1.8} />
        </PulseRoundButton>
        <PulseRoundButton label={lang("UI_CALL_MUTE")} tone={me?.muted ? "light" : "dark"} disabled={!active} onPress={() => void setCallMute(!me?.muted)}>
          <MicOff className={ICON} strokeWidth={1.8} />
        </PulseRoundButton>
        <PulseRoundButton label={lang("UI_CALL_HOLD")} tone={me?.hold ? "light" : "dark"} disabled={!active} onPress={() => void setCallHold(!me?.hold)}>
          <Pause className={ICON} strokeWidth={1.8} />
        </PulseRoundButton>
        <PulseRoundButton
          label={lang("UI_CALL_VIDEO")}
          tone="dark"
          disabled={!active || !videoAllowed}
          onPress={() => {
            openCall();
            void startVideo();
          }}
        >
          <Video className={ICON} strokeWidth={1.8} />
        </PulseRoundButton>
        <PulseRoundButton label={lang("UI_CALL_END")} tone="danger" onPress={() => void hangupCall()}>
          <PhoneOff className={ICON} strokeWidth={1.8} />
        </PulseRoundButton>
      </div>
    </div>
  );
}
