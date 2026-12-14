import { faMobileScreenButton } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import { stopShare } from "@/lib/screenShare";
import { PULSE_GREEN, PULSE_SUBTITLE, PULSE_TITLE, PulseStopButton } from "@/components/pulse/pulseUi";

/** Show phone nearby opened from the ears: who watches and a stop button. */
export default function ShareExpanded() {
  const lang = useLang();
  const viewers = useAppSelector((s) => s.screenShare.viewers.length);
  return (
    <div className="absolute inset-0 flex items-center gap-[calc(var(--u)*12)] p-[calc(var(--u)*24)]">
      <span className="grid size-[calc(var(--u)*44)] shrink-0 place-items-center rounded-full" style={{ background: PULSE_GREEN }}>
        <FaIcon icon={faMobileScreenButton} className="size-[calc(var(--u)*20)]" style={{ color: "#ffffff" }} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block ${PULSE_TITLE}`}>{lang("UI_SHOW_PHONE_NEARBY")}</span>
        <span className={`block ${PULSE_SUBTITLE}`}>
          {viewers > 0 ? lang("UI_SHOW_PHONE_VIEWERS", viewers) : lang("UI_SHOW_PHONE_WAITING")}
        </span>
      </span>
      <PulseStopButton label={lang("UI_SHOW_PHONE_STOP")} onPress={() => stopShare()} />
    </div>
  );
}
