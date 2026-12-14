import { motion } from "motion/react";
import { Phone, PhoneOff, Video } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { setCallMinimized } from "@/store/activeCallSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { acceptCall, declineCall } from "@/lib/call";
import Avatar from "@/components/Avatar";
import { isVideoInvite, otherOf, useCallAvatar, useCallName, useCallStatusLine, withCallNumber } from "@/components/call/useCallInfo";
import { PULSE_INVITE_HINT_H, PULSE_LEAD, u } from "@/components/pulseGeometry";
import { PULSE_SUBTITLE, PULSE_TITLE, PulseRoundButton } from "@/components/pulse/pulseUi";
import type { PhoneCallView } from "@/types/phone";

/** Ringing call: caller picture and name, red decline and green accept. Tapping the rest opens the full call screen. */
export default function IncomingCallView({ call }: { call: PhoneCallView }) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const other = otherOf(call);
  const name = useCallName(other, call);
  const avatar = useCallAvatar(other);
  const status = useCallStatusLine(call, 0);
  const videoInvite = isVideoInvite(call);
  const AcceptIcon = videoInvite ? Video : Phone;

  return (
    <div className="absolute inset-0 flex cursor-pointer flex-col p-[calc(var(--u)*24)]" onClick={() => dispatch(setCallMinimized(false))}>
      <div className="flex items-center gap-[calc(var(--u)*8)]" style={{ height: u(PULSE_LEAD) }}>
        <Avatar src={avatar} name={name} initialSize={18} className="size-[calc(var(--u)*48)] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className={`${PULSE_TITLE} font-semibold`}>{name}</p>
          <p className={`${PULSE_SUBTITLE} tabular-nums`}>{withCallNumber(other, name, status)}</p>
        </div>
        <div className="flex shrink-0 gap-[calc(var(--u)*8)]">
          <PulseRoundButton label={lang("UI_CALL_DECLINE")} tone="danger" onPress={() => void declineCall()}>
            <PhoneOff className="size-[calc(var(--u)*22)]" strokeWidth={1.8} />
          </PulseRoundButton>
          <PulseRoundButton
            label={lang(call.answerBlocked ? "UI_CALL_CANT_ANSWER" : "UI_CALL_ACCEPT")}
            tone="accept"
            disabled={call.answerBlocked}
            onPress={() => void acceptCall()}
          >
            <motion.span {...anim.pulseWiggle} className="grid place-items-center">
              <AcceptIcon className="size-[calc(var(--u)*22)]" strokeWidth={1.8} />
            </motion.span>
          </PulseRoundButton>
        </div>
      </div>
      {videoInvite && (
        <p
          data-video-invite-hint
          className="flex items-end justify-center gap-[calc(var(--u)*5)] text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] text-[rgba(255,255,255,0.7)]"
          style={{ height: u(PULSE_INVITE_HINT_H) }}
        >
          <Video className="w-[calc(var(--u)*13)] shrink-0" strokeWidth={2.2} />
          <span className="truncate">{lang("UI_CALL_VIDEO_INVITE_HINT")}</span>
        </p>
      )}
    </div>
  );
}
