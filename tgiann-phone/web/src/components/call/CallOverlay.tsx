import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Disc, Video } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { clearEndedCall, setCallAddOpen, setCallKeypad } from "@/store/activeCallSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { inviteToCall } from "@/lib/call";
import { formatPhoneNumber } from "@/lib/format";
import Avatar from "@/components/Avatar";
import RemoteImage from "@/components/RemoteImage";
import ContactPickSheet from "@/components/chat/ContactPickSheet";
import CallControls from "@/components/call/CallControls";
import CallKeypad from "@/components/call/CallKeypad";
import CallParticipants from "@/components/call/CallParticipants";
import CallInviteNotice from "@/components/call/CallInviteNotice";
import VideoCallScreen from "@/components/call/VideoCallScreen";
import TgiAvatarPoster from "@/components/call/TgiAvatarPoster";
import { decodeTgiAvatar, isTgiAvatarCode } from "@lib-shared/tgiAvatar/tgiAvatarCode";
import { useVideoStreams } from "@/lib/videoStreams";
import { isMaskedNumber, isVideoInvite, otherOf, useCallAvatar, useCallElapsed, useCallName, useCallStatusLine } from "@/components/call/useCallInfo";
import { useCallSounds } from "@/components/call/useCallSounds";
import type { PhoneCallView } from "@/types/phone";

const ENDED_HOLD_MS = 1800;

/** Full-screen call layer over everything (lock screen included). Baseline
 *  layout: the contact's picture blurred behind, name + status on top,
 *  the round controls at the bottom. */
export default function CallOverlay() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const call = useAppSelector((s) => s.activeCall.call);
  const minimized = useAppSelector((s) => s.activeCall.minimized);
  useCallSounds();

  useEffect(() => {
    if (call?.status !== "ended") return;
    const timer = window.setTimeout(() => dispatch(clearEndedCall()), ENDED_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [call?.status, call?.id, dispatch]);

  return (
    <AnimatePresence>
      {call && !minimized && (
        <motion.div key={`call-${call.id}`} {...anim.callScreen} className="absolute inset-0 z-30 overflow-hidden bg-[#0f1115]">
          <CallScreen call={call} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CallScreen({ call }: { call: PhoneCallView }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const keypadOpen = useAppSelector((s) => s.activeCall.keypadOpen);
  const addOpen = useAppSelector((s) => s.activeCall.addOpen);
  const recordingNotice = useAppSelector((s) => s.activeCall.recordingNotice);
  const other = otherOf(call);
  const name = useCallName(other, call);
  const avatar = useCallAvatar(other);
  const elapsed = useCallElapsed();
  const statusLine = useCallStatusLine(call, elapsed);
  const others = (call.participants ?? []).filter((p) => p.number !== call.me && p.state !== "left" && p.state !== "declined" && p.state !== "missed");
  const group = !call.invite && others.length > 1;
  const recording = call.recording !== undefined && call.status === "active";
  const videoOn = useAppSelector((s) => s.activeCall.videoOn);
  const streams = useVideoStreams();
  const remoteVideo = others.some((p) => p.video && p.state === "joined");
  if (call.status === "active" && (videoOn || remoteVideo || Object.keys(streams.remote).length > 0)) {
    return <VideoCallScreen call={call} />;
  }

  // A caller with a TGI Avatar gets a contact poster: their color behind them and the face large
  const poster = !group && isTgiAvatarCode(avatar) ? decodeTgiAvatar(avatar) : null;

  return (
    <>
      {poster ? (
        <TgiAvatarPoster tgiAvatar={poster} />
      ) : (
        avatar && <RemoteImage src={avatar} className="pointer-events-none absolute inset-[-10%] size-[120%] object-cover" style={{ filter: "blur(calc(var(--u)*24)) brightness(0.45)" }} fallback={null} />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60" />

      <div className="absolute inset-x-0 top-[calc(var(--u)*110)] flex flex-col items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*24)]">
        {group ? (
          <span className="text-[calc(var(--u)*13)] font-medium uppercase tracking-wide text-white/60">{lang("UI_CALL_GROUP")}</span>
        ) : poster ? null : (
          <Avatar src={avatar} name={name} initialSize={40} className="size-[calc(var(--u)*110)]" />
        )}
        <p className="max-w-full truncate text-[calc(var(--u)*28)] leading-[calc(var(--u)*34)] font-semibold text-white">
          {group ? lang("UI_CALL_PARTICIPANTS", others.length + 1) : name}
        </p>
        {!group && other && !isMaskedNumber(other) && name !== formatPhoneNumber(other) && (
          <p className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] text-white/60">{formatPhoneNumber(other)}</p>
        )}
        <p className="text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] tabular-nums text-white/80">{statusLine}</p>
        {isVideoInvite(call) && (
          <span data-video-invite-hint className="flex items-center gap-[calc(var(--u)*6)] rounded-full bg-white/15 px-[calc(var(--u)*12)] py-[calc(var(--u)*5)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium text-white/90">
            <Video className="w-[calc(var(--u)*15)] shrink-0" strokeWidth={2} />
            {lang("UI_CALL_VIDEO_INVITE_HINT")}
          </span>
        )}
        {recording && (
          <span className="flex items-center gap-[calc(var(--u)*6)] rounded-full bg-[#ff453a]/20 px-[calc(var(--u)*12)] py-[calc(var(--u)*4)] text-[calc(var(--u)*12)] font-medium text-[#ff6b60]">
            <Disc className="w-[calc(var(--u)*14)]" strokeWidth={2.2} />
            {lang("UI_CALL_RECORDING")}
          </span>
        )}
        {recordingNotice && <p className="text-center text-[calc(var(--u)*12)] text-[#ff9f0a]">{lang("UI_CALL_RECORDING_NOTICE", recordingNotice)}</p>}
        {call.status === "active" && <CallInviteNotice />}
        {group && <CallParticipants call={call} />}
      </div>

      <div className="absolute inset-x-0 bottom-[calc(var(--u)*56)]">
        <CallControls />
      </div>

      <CallKeypad open={keypadOpen} onClose={() => dispatch(setCallKeypad(false))} />
      <ContactPickSheet
        open={addOpen}
        onClose={() => dispatch(setCallAddOpen(false))}
        onPick={(contact) => {
          dispatch(setCallAddOpen(false));
          void inviteToCall(contact.number);
        }}
        onNumber={(number) => {
          dispatch(setCallAddOpen(false));
          void inviteToCall(number);
        }}
      />
    </>
  );
}
