import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Maximize2, MicOff, Phone, PhoneOff, Volume2 } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { appCallAction } from "@/lib/appCall";
import { openApp } from "@/store/phoneSlice";
import type { AppCallView } from "@/store/appCallSlice";
import Avatar from "@/components/Avatar";
import { formatCallTimer } from "@/components/call/useCallInfo";
import { PULSE_APP_CALL_BUTTON, PULSE_LEAD, u } from "@/components/pulseGeometry";
import {
  PULSE_SUBTITLE,
  PULSE_TITLE,
  PulseRoundButton,
} from "@/components/pulse/pulseUi";

const ICON = "size-[calc(var(--u)*22)]";
const BIG_ICON = "size-[calc(var(--u)*24)]";

const GLYPH = 22;

function useSinceSeconds(since: number | null): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (since === null) return;
    const tick = () =>
      setSeconds(Math.max(0, Math.floor((Date.now() - since) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [since]);
  return since === null ? 0 : seconds;
}

function useStatusLine(call: AppCallView): string {
  const lang = useLang();
  const elapsed = useSinceSeconds(call.since);
  if (call.status === "active") return formatCallTimer(elapsed);
  return lang(
    call.direction === "incoming" ? "UI_CALL_INCOMING" : "UI_CALL_CALLING",
  );
}

/** Brings the app to the front with its call screen. */
function useOpenCall(call: AppCallView) {
  const dispatch = useAppDispatch();
  return () => {
    dispatch(openApp(call.app));
    appCallAction("open");
  };
}

/** App call tucked away: green handset on the left, running time (or "Calling...") on the right. */
export function AppCallEars({ call }: { call: AppCallView }) {
  const label = useStatusLine(call);
  return (
    <>
      <span
        className="flex shrink-0 items-center justify-center rounded-full bg-[#16b364]"
        style={{ width: u(GLYPH), height: u(GLYPH) }}
      >
        <Phone className="w-[calc(var(--u)*12)] text-white" strokeWidth={2.4} />
      </span>
      <span className="mr-[calc(var(--u)*4)] max-w-[calc(var(--u)*40)] truncate text-[calc(var(--u)*12)] leading-[1.3] font-semibold tabular-nums text-[#16b364]">
        {label}
      </span>
    </>
  );
}

/** App call opened from the ears: caller row (tap opens the app's call screen), speaker, mute and hang up. */
export function AppCallExpanded({ call }: { call: AppCallView }) {
  const lang = useLang();
  const status = useStatusLine(call);
  const openCall = useOpenCall(call);
  const active = call.status === "active";
  return (
    <div className="absolute inset-0 flex flex-col gap-[calc(var(--u)*12)] p-[calc(var(--u)*24)]">
      <div
        className="flex cursor-pointer items-center gap-[calc(var(--u)*8)]"
        style={{ height: u(PULSE_LEAD) }}
        onClick={openCall}
      >
        <Avatar
          src={call.avatarUrl}
          name={call.name}
          initialSize={18}
          className="size-[calc(var(--u)*48)] shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className={PULSE_TITLE}>{call.name}</p>
          <p className={`${PULSE_SUBTITLE} tabular-nums`}>{status}</p>
        </div>
        <Maximize2
          aria-label={lang("UI_CALL_SHOW")}
          className="size-[calc(var(--u)*20)] shrink-0 text-white"
          strokeWidth={1.8}
        />
      </div>
      <div className="flex items-center justify-center gap-[calc(var(--u)*32)]">
        <PulseRoundButton
          label={lang("UI_CALL_SPEAKER")}
          tone={call.speaker ? "light" : "dark"}
          disabled={!active}
          size={PULSE_APP_CALL_BUTTON}
          onPress={() => appCallAction("speaker", !call.speaker)}
        >
          <Volume2 className={BIG_ICON} strokeWidth={1.8} />
        </PulseRoundButton>
        <PulseRoundButton
          label={lang("UI_CALL_MUTE")}
          tone={call.muted ? "light" : "dark"}
          disabled={!active}
          size={PULSE_APP_CALL_BUTTON}
          onPress={() => appCallAction("mute", !call.muted)}
        >
          <MicOff className={BIG_ICON} strokeWidth={1.8} />
        </PulseRoundButton>
        <PulseRoundButton
          label={lang("UI_CALL_END")}
          tone="danger"
          size={PULSE_APP_CALL_BUTTON}
          onPress={() => appCallAction("end")}
        >
          <PhoneOff className={BIG_ICON} strokeWidth={1.8} />
        </PulseRoundButton>
      </div>
    </div>
  );
}

/** App call ringing: caller picture and name, red decline and green accept. Tapping the rest opens the app. */
export function AppIncomingCallView({ call }: { call: AppCallView }) {
  const anim = useAnim();
  const lang = useLang();
  const status = useStatusLine(call);
  const openCall = useOpenCall(call);
  return (
    <div
      className="absolute inset-0 flex cursor-pointer flex-col p-[calc(var(--u)*24)]"
      onClick={openCall}
    >
      <div
        className="flex items-center gap-[calc(var(--u)*8)]"
        style={{ height: u(PULSE_LEAD) }}
      >
        <Avatar
          src={call.avatarUrl}
          name={call.name}
          initialSize={18}
          className="size-[calc(var(--u)*48)] shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className={`${PULSE_TITLE} font-semibold`}>{call.name}</p>
          <p className={PULSE_SUBTITLE}>{status}</p>
        </div>
        <div
          className="flex shrink-0 gap-[calc(var(--u)*8)]"
          onClick={(e) => e.stopPropagation()}
        >
          <PulseRoundButton
            label={lang("UI_CALL_DECLINE")}
            tone="danger"
            onPress={() => appCallAction("decline")}
          >
            <PhoneOff className={ICON} strokeWidth={1.8} />
          </PulseRoundButton>
          <PulseRoundButton
            label={lang("UI_CALL_ACCEPT")}
            tone="accept"
            onPress={() => appCallAction("accept")}
          >
            <motion.span
              {...anim.pulseWiggle}
              className="grid place-items-center"
            >
              <Phone className={ICON} strokeWidth={1.8} />
            </motion.span>
          </PulseRoundButton>
        </div>
      </div>
    </div>
  );
}
