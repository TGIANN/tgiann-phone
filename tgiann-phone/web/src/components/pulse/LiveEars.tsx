import { motion } from "motion/react";
import { Camera, Check, Mic, Phone, Video, X } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import type { PulseActivity } from "@/store/pulseActivitySlice";
import { formatCallTimer, useCallElapsed } from "@/components/call/useCallInfo";
import { u } from "@/components/pulseGeometry";
import { faEye, faMobileScreenButton } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import type { ActionFlash } from "@/lib/pulseAction";

const GLYPH = 22;
const RING_R = 10.25;
const RING_C = 2 * Math.PI * RING_R;

function ProgressRing({ activity }: { activity: PulseActivity }) {
  const done = activity.status === "done";
  const failed = activity.status === "failed";
  const color = done ? "#16b364" : failed ? "#ef4444" : "#0089ff";
  const indeterminate = activity.status === "active" && activity.progress === null;
  const progress = done ? 1 : (activity.progress ?? 0.25);
  const anim = useAnim();
  const spin = indeterminate && anim.dur(1) > 0;

  return (
    <span className="relative flex shrink-0 items-center justify-center" style={{ width: u(GLYPH), height: u(GLYPH) }}>
      <motion.svg
        viewBox="0 0 24 24"
        className="absolute inset-0 size-full"
        animate={spin ? { transform: ["rotate(-90deg)", "rotate(270deg)"] } : { transform: "rotate(-90deg)" }}
        transition={spin ? { duration: 1, repeat: Infinity, ease: "linear" } : { duration: 0 }}
      >
        <circle cx="12" cy="12" r={RING_R} fill="none" stroke={color} strokeOpacity={0.25} strokeWidth="2.75" />
        <circle
          cx="12"
          cy="12"
          r={RING_R}
          fill="none"
          stroke={color}
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeDasharray={RING_C}
          strokeDashoffset={RING_C * (1 - progress)}
          style={{ transition: `stroke-dashoffset ${anim.dur(0.2)}s linear` }}
        />
      </motion.svg>
      {done && <Check className="relative w-[calc(var(--u)*12)]" strokeWidth={3} style={{ color }} />}
      {failed && <X className="relative w-[calc(var(--u)*12)]" strokeWidth={3} style={{ color }} />}
    </span>
  );
}

/** Upload: media badge on the left, progress ring → check/cross on the right. */
export function UploadEars({ activity }: { activity: PulseActivity }) {
  const Icon = activity.kind === "video" ? Video : Camera;
  return (
    <>
      <span className="flex shrink-0 items-center justify-center rounded-full bg-[#0089ff]" style={{ width: u(GLYPH), height: u(GLYPH) }}>
        <Icon className="w-[calc(var(--u)*12)] text-white" strokeWidth={2.4} />
      </span>
      <ProgressRing activity={activity} />
    </>
  );
}

/** Voice memo: red mic on the left; a pulsing dot while recording, the upload ring after. */
export function VoiceEars({ activity }: { activity: PulseActivity }) {
  const anim = useAnim();
  const recording = useAppSelector((s) => s.voice.recordingSince !== null);
  return (
    <>
      <span className="flex shrink-0 items-center justify-center rounded-full bg-[#ef4444]" style={{ width: u(GLYPH), height: u(GLYPH) }}>
        <Mic className="w-[calc(var(--u)*12)] text-white" strokeWidth={2.4} />
      </span>
      {recording ? (
        <span className="flex shrink-0 items-center justify-center" style={{ width: u(GLYPH), height: u(GLYPH) }}>
          <motion.span {...anim.recPulse} className="block size-[calc(var(--u)*10)] rounded-full bg-[#ef4444]" />
        </span>
      ) : (
        <ProgressRing activity={activity} />
      )}
    </>
  );
}

/** Live call tucked away: green handset on the left, running time (or "Calling...") on the right. */
export function CallEars() {
  const lang = useLang();
  const elapsed = useCallElapsed();
  const status = useAppSelector((s) => s.activeCall.call?.status);
  const recording = useAppSelector((s) => s.activeCall.call?.voicemail?.recording === true);
  const label = status === "active" || (status === "voicemail" && recording) ? formatCallTimer(elapsed) : status === "voicemail" ? lang("UI_CALL_VOICEMAIL") : lang("UI_CALL_CALLING");
  return (
    <>
      <span className="flex shrink-0 items-center justify-center rounded-full bg-[#16b364]" style={{ width: u(GLYPH), height: u(GLYPH) }}>
        <Phone className="w-[calc(var(--u)*12)] text-white" strokeWidth={2.4} />
      </span>
      <span className="mr-[calc(var(--u)*4)] max-w-[calc(var(--u)*40)] truncate text-[calc(var(--u)*12)] leading-[1.3] font-semibold tabular-nums text-[#16b364]">{label}</span>
    </>
  );
}

/** Show phone nearby: green phone on the left; how many watch on the right, a soft pulse while nobody is close. */
export function ShareEars() {
  const anim = useAnim();
  const viewers = useAppSelector((s) => s.screenShare.viewers.length);
  return (
    <>
      <span className="flex shrink-0 items-center justify-center rounded-full bg-[#16b364]" style={{ width: u(GLYPH), height: u(GLYPH) }}>
        <FaIcon icon={faMobileScreenButton} className="size-[calc(var(--u)*11)]" style={{ color: "#ffffff" }} />
      </span>
      {viewers > 0 ? (
        <span className="mr-[calc(var(--u)*4)] flex items-center gap-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-[1.3] font-semibold tabular-nums text-[#16b364]">
          <FaIcon icon={faEye} className="size-[calc(var(--u)*11)]" />
          {viewers}
        </span>
      ) : (
        <span className="flex shrink-0 items-center justify-center" style={{ width: u(GLYPH), height: u(GLYPH) }}>
          <motion.span {...anim.recPulse} className="block size-[calc(var(--u)*9)] rounded-full bg-[#16b364]" />
        </span>
      )}
    </>
  );
}

const SILENT_RED = "#fd4f30";
const BELL_W = 15;
const BELL_H = 17;
const SLOT_W = 40;

/** Ring / Silent switch (Do Not Disturb): bell in a red capsule with a slash while silent, the state on the right. */
export function SilentEars({ silent }: { silent: boolean }) {
  const anim = useAnim();
  const lang = useLang();
  return (
    <>
      <span className="relative shrink-0" style={{ width: u(SLOT_W), height: u(GLYPH) }}>
        {silent && <motion.span {...anim.pulseSilentPill} className="absolute inset-0 origin-left rounded-full" style={{ background: SILENT_RED }} />}
        <motion.span {...anim.pulseBell(silent)} className="absolute" style={{ left: u(4), top: u((GLYPH - BELL_H) / 2), width: u(BELL_W), height: u(BELL_H) }}>
          <svg viewBox="0 0 15 17" fill="none" className="block size-full text-white">
            <path
              d="M1.17969 13.3125H13.5625C14.2969 13.3125 14.7422 12.9375 14.7422 12.3672C14.7422 11.5859 13.9453 10.8828 13.2734 10.1875C12.7578 9.64844 12.6172 8.53906 12.5547 7.64062C12.5 4.64062 11.7031 2.57812 9.625 1.82812C9.32812 0.804688 8.52344 0 7.36719 0C6.21875 0 5.40625 0.804688 5.11719 1.82812C3.03906 2.57812 2.24219 4.64062 2.1875 7.64062C2.125 8.53906 1.98438 9.64844 1.46875 10.1875C0.789062 10.8828 0 11.5859 0 12.3672C0 12.9375 0.4375 13.3125 1.17969 13.3125ZM7.36719 16.4453C8.69531 16.4453 9.66406 15.4766 9.76562 14.3828H4.97656C5.07812 15.4766 6.04688 16.4453 7.36719 16.4453Z"
              fill="currentColor"
            />
          </svg>
          {silent && (
            <span className="absolute -rotate-40" style={{ left: u(BELL_W / 2 - 1.5), top: u(-2), width: u(3), height: u(BELL_H + 4) }}>
              <motion.span {...anim.pulseBellSlash} className="flex size-full origin-top justify-center rounded-full" style={{ background: SILENT_RED }}>
                <span className="h-full w-[calc(var(--u)*1)] rounded-full bg-white" />
              </motion.span>
            </span>
          )}
        </motion.span>
      </span>
      <span className="mr-[calc(var(--u)*4)] text-[calc(var(--u)*12)] font-medium" style={{ color: silent ? SILENT_RED : "#ffffff" }}>
        {lang(silent ? "UI_PULSE_SILENT" : "UI_PULSE_RING")}
      </span>
    </>
  );
}

/** TGI Key: the action's glyph in its color while held, then the result or the "Hold" hint on the right. */
export function ActionEars({ flash }: { flash: ActionFlash }) {
  return (
    <>
      <motion.span
        className="relative flex shrink-0 items-center justify-center rounded-full"
        style={{ width: u(SLOT_W), height: u(GLYPH), background: flash.color }}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: flash.pending ? 0.9 : 1, opacity: 1 }}
        transition={{ type: "spring", bounce: 0, duration: flash.pending ? 0.5 : 0.25 }}
      >
        <FaIcon icon={flash.icon} className="size-[calc(var(--u)*12)]" style={{ color: "#ffffff" }} />
      </motion.span>
      {flash.label && (
        <motion.span
          key={flash.label}
          className="mr-[calc(var(--u)*4)] truncate text-right text-[calc(var(--u)*12)] font-medium"
          style={{ color: flash.color, maxWidth: u(84) }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          {flash.label}
        </motion.span>
      )}
    </>
  );
}
