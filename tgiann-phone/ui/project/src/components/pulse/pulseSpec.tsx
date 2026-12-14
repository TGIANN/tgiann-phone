import type { ReactNode } from "react";
import type { PulseSize } from "@/lib/anim/pulse";
import type { PhoneNotification } from "@/store/notifSlice";
import type { PhoneCallView } from "@/types/phone";
import type { AppCallView } from "@/store/appCallSlice";
import type { ClockRing } from "@/components/apps/clock/clockTypes";
import type { SilentFlash } from "@/lib/pulseSilent";
import type { ActionFlash } from "@/lib/pulseAction";
import {
  PULSE_ACTIONS_H,
  PULSE_CAPSULE_H,
  PULSE_CAPSULE_R,
  PULSE_HOLE,
  PULSE_HOLE_R,
  PULSE_HOLE_TOP,
  PULSE_ACTIONS_R,
  PULSE_BANNER_PAD,
  PULSE_BANNER_R,
  PULSE_APP_CALL_H,
  PULSE_CALL_H,
  PULSE_CARD_RADIUS,
  PULSE_COMPACT_W,
  PULSE_INVITE_HINT_H,
  PULSE_LEAD,
  PULSE_MSG_LINE_H,
  PULSE_ROW_H,
  PULSE_TIMER,
  PULSE_TITLE_LINE_H,
  PULSE_TOP,
  PULSE_VOICE_H,
  PULSE_WIDE_W,
  u,
} from "@/components/pulseGeometry";
import { isVideoInvite } from "@/components/call/useCallInfo";
import type { PulseLive } from "@/components/pulse/usePulseLive";
import IncomingCallView from "@/components/pulse/views/IncomingCallView";
import ClockRingView from "@/components/pulse/views/ClockRingView";
import CallExpanded from "@/components/pulse/views/CallExpanded";
import VoiceExpanded from "@/components/pulse/views/VoiceExpanded";
import TimerExpanded from "@/components/pulse/views/TimerExpanded";
import ShareExpanded from "@/components/pulse/views/ShareExpanded";
import {
  AppCallEars,
  AppCallExpanded,
  AppIncomingCallView,
} from "@/components/pulse/views/AppCallViews";
import PlainBanner from "@/components/pulse/PlainBanner";
import ActionsBanner from "@/components/pulse/ActionsBanner";
import {
  ActionEars,
  CallEars,
  SilentEars,
  ShareEars,
  UploadEars,
  VoiceEars,
} from "@/components/pulse/LiveEars";
import TimerEars from "@/components/apps/clock/TimerEars";
import LockFaceView from "@/components/pulse/views/LockFaceView";
import type { FacePhase } from "@/components/pulse/useTgiFacePhase";

export type PulseViewKind =
  "idle" | "incoming" | "clock" | "banner" | "silent" | "compact" | "expanded" | "lock";

/** What the pulse shows right now: content key, size class, target box and the content itself. */
export interface PulseSpec {
  kind: PulseViewKind;
  key: string;
  size: PulseSize;
  w: number;
  h: number;
  r: number;
  /** Top of the box inside the shape box (PULSE_TOP down): centred on the hole for the hole and capsules, 0 for cards. */
  y: number;
  node: ReactNode;
}

/** Top inside the shape box of a box of height `h` centred on the hole. */
const onHole = (h: number) => PULSE_HOLE.cy - h / 2 - PULSE_TOP;

/** The idle pulse: just the camera hole. */
export const PULSE_IDLE_BOX = { w: PULSE_HOLE.d, h: PULSE_HOLE.d, r: PULSE_HOLE_R, y: PULSE_HOLE_TOP - PULSE_TOP };

export interface PulseInputs {
  incoming: PhoneCallView | null;
  clockRing: ClockRing | null;
  banner: PhoneNotification | null;
  bannerLines: number;
  onBannerAction: (action: "accept" | "decline") => void;
  silent: SilentFlash | null;
  action: ActionFlash | null;
  live: PulseLive | null;
  liveOpen: boolean;
  call: PhoneCallView | null;
  /** Another app's call ringing while that app is not in front. */
  appIncoming: AppCallView | null;
  appCall: AppCallView | null;
  /** Lock screen / passcode pad: the lock and the TGI Face scan. */
  lockFace: FacePhase | null;
}

/** Round glyphs of the ears sit concentric with the capsule's end caps. */
const EAR_PAD = PULSE_CAPSULE_R - 11;

const IDLE: PulseSpec = {
  kind: "idle",
  key: "idle",
  size: "idle",
  ...PULSE_IDLE_BOX,
  node: null,
};

const wide = (
  kind: PulseViewKind,
  key: string,
  h: number,
  r: number,
  node: ReactNode,
): PulseSpec => ({ kind, key, size: "wide", w: PULSE_WIDE_W, h, r, y: 0, node });

/** Lock beside the camera: a small capsule around the hole with the padlock on its left; the TGI Face scan opens a square. */
const PULSE_LOCK_W = 72;
const PULSE_LOCK_H = 26;
const PULSE_FACE_W = 150;
const PULSE_FACE_H = 146;
const PULSE_FACE_R = 34;

function lockSpec(phase: FacePhase): PulseSpec {
  const scan = phase === "scan" || phase === "match" || phase === "fail";
  return {
    kind: "lock",
    key: scan ? "lock-face" : "lock",
    size: scan ? "medium" : "compact",
    w: scan ? PULSE_FACE_W : PULSE_LOCK_W,
    h: scan ? PULSE_FACE_H : PULSE_LOCK_H,
    r: scan ? PULSE_FACE_R : PULSE_LOCK_H / 2,
    y: scan ? 0 : onHole(PULSE_LOCK_H),
    node: <LockFaceView phase={phase} />,
  };
}

/** TGI Key result: glyph left, a short word right. */
const PULSE_ACTION_W = 300;

/** Show phone nearby only needs an icon and a count beside the hole. */
const PULSE_SHARE_W = 190;

function ears(
  kind: PulseViewKind,
  key: string,
  children: ReactNode,
  w: number = PULSE_COMPACT_W,
): PulseSpec {
  return {
    kind,
    key,
    size: "compact",
    w,
    h: PULSE_CAPSULE_H,
    r: PULSE_CAPSULE_R,
    y: onHole(PULSE_CAPSULE_H),
    node: (
      <div
        className="absolute inset-0 flex items-center justify-between"
        style={{ paddingLeft: u(EAR_PAD), paddingRight: u(EAR_PAD) }}
      >
        {children}
      </div>
    ),
  };
}

function bannerHeight(banner: PhoneNotification, lines: number) {
  if (banner.actions) return PULSE_ACTIONS_H;
  const text =
    lines > 0
      ? PULSE_TITLE_LINE_H + lines * PULSE_MSG_LINE_H
      : PULSE_TITLE_LINE_H + PULSE_MSG_LINE_H;
  return PULSE_BANNER_PAD * 2 + Math.max(PULSE_LEAD, text);
}

function liveSpec(
  live: PulseLive,
  open: boolean,
  call: PhoneCallView | null,
  appCall: AppCallView | null,
): PulseSpec {
  if (open && live.kind === "call" && call)
    return wide(
      "expanded",
      "open-call",
      PULSE_CALL_H,
      PULSE_CARD_RADIUS,
      <CallExpanded call={call} />,
    );
  if (open && live.kind === "appCall" && appCall)
    return wide(
      "expanded",
      "open-app-call",
      PULSE_APP_CALL_H,
      PULSE_CARD_RADIUS,
      <AppCallExpanded call={appCall} />,
    );
  if (open && live.kind === "voice")
    return wide(
      "expanded",
      `open-${live.key}`,
      PULSE_VOICE_H,
      PULSE_VOICE_H / 2,
      <VoiceExpanded />,
    );
  if (open && live.kind === "share")
    return wide("expanded", "open-share", PULSE_VOICE_H, PULSE_VOICE_H / 2, <ShareExpanded />);
  if (open && live.kind === "timer") {
    return {
      kind: "expanded",
      key: "open-timer",
      size: "medium",
      w: PULSE_TIMER.width,
      h: PULSE_TIMER.height,
      r: PULSE_TIMER.height / 2,
      y: 0,
      node: <TimerExpanded />,
    };
  }
  const key = `live-${live.key}`;
  if (live.kind === "call") return ears("compact", key, <CallEars />);
  if (live.kind === "appCall" && appCall)
    return ears("compact", key, <AppCallEars call={appCall} />);
  if (live.kind === "timer") return ears("compact", key, <TimerEars />);
  if (live.kind === "share") return ears("compact", key, <ShareEars />, PULSE_SHARE_W);
  if (live.activity && live.kind === "voice")
    return ears("compact", key, <VoiceEars activity={live.activity} />);
  if (live.activity)
    return ears("compact", key, <UploadEars activity={live.activity} />);
  return IDLE;
}

/** One pulse, one view: ringing call, then ringing clock, notification, Ring / Silent flash, the lock screen lock, pulse activity, the idle hole. */
export function resolvePulseSpec(i: PulseInputs): PulseSpec {
  if (i.incoming) {
    const invite = isVideoInvite(i.incoming);
    const h = PULSE_ROW_H + (invite ? PULSE_INVITE_HINT_H : 0);
    return wide(
      "incoming",
      `incoming-${i.incoming.id}`,
      h,
      invite ? 40 : h / 2,
      <IncomingCallView call={i.incoming} />,
    );
  }
  if (i.appIncoming)
    return wide(
      "incoming",
      `app-incoming-${i.appIncoming.app}-${i.appIncoming.id}`,
      PULSE_ROW_H,
      PULSE_ROW_H / 2,
      <AppIncomingCallView call={i.appIncoming} />,
    );
  if (i.clockRing) {
    const key =
      i.clockRing.kind === "alarm"
        ? `alarm-${i.clockRing.alarmId}`
        : "timer-ring";
    return wide(
      "clock",
      key,
      PULSE_ROW_H,
      PULSE_ROW_H / 2,
      <ClockRingView ring={i.clockRing} />,
    );
  }
  if (i.banner) {
    const h = bannerHeight(i.banner, i.bannerLines);
    const node = i.banner.actions ? (
      <ActionsBanner notif={i.banner} onAction={i.onBannerAction} />
    ) : (
      <PlainBanner notif={i.banner} />
    );
    return wide(
      "banner",
      `banner-${i.banner.id}`,
      h,
      i.banner.actions ? PULSE_ACTIONS_R : PULSE_BANNER_R,
      node,
    );
  }
  if (i.silent)
    return ears(
      "silent",
      `silent-${i.silent.id}`,
      <SilentEars silent={i.silent.silent} />,
    );
  if (i.action)
    return ears(
      "silent",
      `action-${i.action.id}`,
      <ActionEars flash={i.action} />,
      i.action.label ? PULSE_ACTION_W : undefined,
    );
  if (i.lockFace) return lockSpec(i.lockFace);
  if (i.live) return liveSpec(i.live, i.liveOpen, i.call, i.appCall);
  return IDLE;
}
