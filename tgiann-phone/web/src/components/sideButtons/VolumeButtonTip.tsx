import { faVolumeHigh, faVolumeLow } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";

/** Hover card of a volume button: which volume it moves and where that volume stands. */
export default function VolumeButtonTip({ up }: { up: boolean }) {
  const lang = useLang();
  const ringer = useAppSelector((s) => s.settings.volumeButtonsRinger);
  const level = useAppSelector((s) => s.settings.volumes[ringer ? "ringtone" : "media"]);
  const percent = Math.round(level * 100);
  return (
    <div className="flex w-[calc(var(--u)*196)] items-center gap-[calc(var(--u)*10)] p-[calc(var(--u)*6)]">
      <span className="flex size-[calc(var(--u)*32)] shrink-0 items-center justify-center rounded-[calc(var(--u)*10)] bg-white/10">
        <FaIcon icon={up ? faVolumeHigh : faVolumeLow} className="size-[calc(var(--u)*14)]" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*5)]">
        <span className="flex items-baseline justify-between gap-[calc(var(--u)*8)]">
          <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] font-semibold">{lang(up ? "UI_ACTION_VOLUME_UP" : "UI_ACTION_VOLUME_DOWN")}</span>
          <span className="shrink-0 text-[calc(var(--u)*11)] font-medium tabular-nums text-white/50">{percent}%</span>
        </span>
        <span className="block h-[calc(var(--u)*4)] overflow-hidden rounded-full bg-white/15">
          <span className="block h-full rounded-full bg-white" style={{ width: `${percent}%` }} />
        </span>
        <span className="truncate text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] font-medium text-white/50">{lang(ringer ? "UI_SIDE_VOLUME_RINGER" : "UI_SIDE_VOLUME_MEDIA")}</span>
      </span>
    </div>
  );
}
