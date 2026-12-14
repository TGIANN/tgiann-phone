import { useAppSelector } from "@/app/hooks";
import type { PulseActivity } from "@/store/pulseActivitySlice";
import { useClockStore } from "@/components/apps/clock/clockStore";

export type PulseLiveKind = "call" | "appCall" | "voice" | "upload" | "share" | "timer";

export interface PulseLive {
  kind: PulseLiveKind;
  /** Changes when a different job takes the ears (the expanded state resets with it). */
  key: string;
  activity?: PulseActivity;
  /** Tapping the ears opens the expanded widget. */
  expandable: boolean;
}

/** Background work shown in the ears: a tucked-away call first (the phone's own, then another app's), then the newest pulse activity (hidden while its app is in front), then Show phone nearby, then a running timer. */
export function usePulseLive(): PulseLive | null {
  const open = useAppSelector((s) => s.phone.open);
  const callMinimized = useAppSelector((s) => {
    const call = s.activeCall.call;
    if (!call || !s.activeCall.minimized) return false;
    return (
      call.status === "active" ||
      call.status === "voicemail" ||
      (call.status === "ringing" && call.direction === "outgoing")
    );
  });
  const appCallTucked = useAppSelector((s) => {
    const call = s.appCall.call;
    if (!call || (call.status === "ringing" && call.direction === "incoming"))
      return false;
    return call.minimized || s.phone.peek || s.phone.activeApp !== call.app;
  });
  const activity = useAppSelector((s) => s.pulseActivity.items[0]);
  const inOwnerApp = useAppSelector(
    (s) => activity !== undefined && s.phone.activeApp === activity.app,
  );
  const recording = useAppSelector((s) => s.voice.recordingSince !== null);
  const sharing = useAppSelector((s) => s.screenShare.sharing);
  const timerOn = useClockStore((s) => s.timer !== null);
  const inClock = useAppSelector((s) => s.phone.activeApp === "clock");

  if (!open) return null;
  if (callMinimized) return { kind: "call", key: "call", expandable: true };
  if (appCallTucked)
    return { kind: "appCall", key: "app-call", expandable: true };
  if (activity) {
    if (inOwnerApp) return null;
    if (activity.kind === "voice")
      return {
        kind: "voice",
        key: `voice-${activity.id}`,
        activity,
        expandable: recording,
      };
    return {
      kind: "upload",
      key: `upload-${activity.id}`,
      activity,
      expandable: false,
    };
  }
  if (sharing) return { kind: "share", key: "share", expandable: true };
  if (timerOn && !inClock)
    return { kind: "timer", key: "timer", expandable: true };
  return null;
}
