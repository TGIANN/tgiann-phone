import { useEffect, useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useContactAvatar, useDisplayName } from "@/hooks/useContactName";
import type { PhoneCallView } from "@/types/phone";
import { formatPhoneNumber } from "@/lib/format";

export const formatCallTimer = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Display name of the other side (contact, fixed line label, formatted number). */
/** A caller number a job line hides from its members ("line-<call id>"). */
export function isMaskedNumber(number: string | undefined): boolean {
  return number?.startsWith("line-") === true;
}

export function useCallName(number: string | undefined, call: Pick<PhoneCallView, "fixedLine" | "owner" | "lineCaller">): string {
  const name = useDisplayName(isMaskedNumber(number) ? undefined : number);
  if (call.lineCaller && number === call.lineCaller.number) return call.lineCaller.label;
  return name || call.fixedLine || "";
}

/** Status line of the small call views: a saved name gets its number in front ("(555) 123-4567 · Calling"). */
export function withCallNumber(number: string | undefined, name: string, status: string): string {
  const formatted = number && !isMaskedNumber(number) ? formatPhoneNumber(number) : "";
  return formatted && name && name !== formatted ? `${formatted} · ${status}` : status;
}

/** Photo of a call participant: the live call's per-phone photo, else the contact / shared profile photo. */
export function useCallAvatar(number: string | undefined): string | undefined {
  const fromCall = useAppSelector((s) => (number ? s.activeCall.call?.participants?.find((p) => p.number === number)?.avatarUrl : undefined));
  const fallback = useContactAvatar(number);
  return fromCall || fallback;
}

/** The "other side" of the call for this phone (who added me to a group call, else the first participant that is not me). */
export function otherOf(call: PhoneCallView): string | undefined {
  if (call.invite) return call.invite.by;
  const others = (call.participants ?? []).filter((p) => p.number !== call.me);
  return (others.find((p) => p.state === "joined" || p.state === "ringing") ?? others[0])?.number ?? call.owner;
}

/** Ringing invite into a video call: answering turns the camera on. */
export const isVideoInvite = (call: PhoneCallView) => call.status === "ringing" && call.invite !== undefined && call.video === true;

/** Seconds since the call went active, ticking. */
export function useCallElapsed(): number {
  const activeSince = useAppSelector((s) => s.activeCall.activeSince);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (activeSince === null) return;
    const tick = () => setSeconds(Math.max(0, Math.floor((Date.now() - activeSince) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [activeSince]);
  return activeSince === null ? 0 : seconds;
}

/** Status line under the name: ringing / connected timer / ended reason. */
export function useCallStatusLine(call: PhoneCallView, elapsed: number): string {
  const lang = useLang();
  const me = call.participants?.find((p) => p.number === call.me);
  if (call.status === "failed") return call.failReason === "busy" ? lang("UI_CALL_BUSY") : lang("UI_CALL_UNAVAILABLE");
  if (call.status === "ringing") {
    if (call.invite) return lang(call.video ? "UI_CALL_GROUP_VIDEO_INVITE" : "UI_CALL_GROUP_INVITE", call.invite.count);
    if (call.direction === "incoming") return call.video ? lang("UI_CALL_VIDEO_INCOMING") : lang("UI_CALL_INCOMING");
    return lang("UI_CALL_CALLING");
  }
  if (call.status === "active") return me?.hold ? lang("UI_CALL_ON_HOLD") : formatCallTimer(elapsed);
  if (call.status === "voicemail") return call.voicemail?.recording ? `${lang("UI_CALL_VOICEMAIL_RECORDING")} ${formatCallTimer(elapsed)}` : lang("UI_CALL_VOICEMAIL_GREETING");
  switch (call.endReason) {
    case "declined":
      return lang("UI_CALL_DECLINED");
    case "noAnswer":
      return lang("UI_CALL_NO_ANSWER");
    case "taken":
      return lang("UI_CALL_BUSY");
    default:
      return lang("UI_CALL_ENDED");
  }
}
