import { useEffect, useRef, useState } from "react";
import { BellRing, Lock, Route, Smartphone, Volume2 } from "lucide-react";
import type { PhoneDevice } from "@/types/maps";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatPhoneNumber } from "@/lib/format";
import { mapsDevicePlaySound } from "@/components/apps/maps/mapsApi";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { focusAbovePanel } from "@/components/apps/maps/find/focusAbovePanel";
import { ActionTile, TextRow } from "@/components/apps/maps/find/buttons";
import { useDirections } from "@/components/apps/maps/find/useDirections";
import { hasPosition, useDevicePlace } from "@/components/apps/maps/find/devices/useDevicePlace";

const SOUND_MS = 10_000;

interface DeviceCardProps {
  device: PhoneDevice;
  now: number;
  onLostMode: () => void;
  onError: (key: string) => void;
}

/** Find device card: where it is, Play Sound (online only), Directions, Lost Mode. */
export default function DeviceCard({ device, now, onLostMode, onError }: DeviceCardProps) {
  const t = useFindTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const directions = useDirections();
  const { place, seen } = useDevicePlace(device, now);
  const [ringing, setRinging] = useState(false);
  const focused = useRef(false);
  const lost = device.lostMode;

  useEffect(() => {
    if (focused.current || !hasPosition(device)) return;
    focused.current = true;
    focusAbovePanel(dispatch, device);
  }, [device, dispatch]);

  useEffect(() => {
    if (!ringing) return;
    const timer = window.setTimeout(() => setRinging(false), SOUND_MS);
    return () => window.clearTimeout(timer);
  }, [ringing]);

  const playSound = () => {
    if (ringing) return;
    mapsDevicePlaySound(device.deviceId)
      .then((res) => (res?.ok ? setRinging(true) : onError(res?.error ?? "UI_MAPS_ERR_DEVICE_OFFLINE")))
      .catch(() => onError("UI_MAPS_ERR_FAILED"));
  };

  return (
    <div className="absolute inset-0 overflow-y-auto px-[calc(var(--u)*14)] pb-[calc(var(--u)*16)] [&::-webkit-scrollbar]:hidden">
      <div className="flex items-center gap-[calc(var(--u)*12)]">
        <span className="flex size-[calc(var(--u)*56)] shrink-0 items-center justify-center rounded-full" style={{ background: lost ? "rgba(255,69,58,0.14)" : t.accentSoft, color: lost ? t.danger : t.accent }}>
          <Smartphone className="w-[calc(var(--u)*26)]" strokeWidth={2} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[calc(var(--u)*20)] leading-[calc(var(--u)*26)] font-semibold" style={{ color: t.text }}>
            {device.label}
          </span>
          <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
            {place}
          </span>
          <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: device.online ? t.success : t.muted }}>
            {seen}
          </span>
        </div>
      </div>

      <div className="mt-[calc(var(--u)*14)] flex gap-[calc(var(--u)*8)]">
        <ActionTile
          icon={ringing ? BellRing : Volume2}
          label={lang(ringing ? "UI_MAPS_SOUND_PLAYING" : "UI_MAPS_PLAY_SOUND")}
          onClick={playSound}
          disabled={!device.online}
          hint={lang("UI_MAPS_SOUND_OFFLINE")}
        />
        <ActionTile icon={Route} label={lang("UI_MAPS_DIRECTIONS")} onClick={() => hasPosition(device) && directions(device, device.label)} disabled={!hasPosition(device) || device.isThis} hint={lang(device.isThis ? "UI_MAPS_DEVICE_WITH_YOU" : "UI_MAPS_NO_LOCATION")} />
      </div>

      <div className="mt-[calc(var(--u)*12)] overflow-hidden rounded-[calc(var(--u)*16)]" style={{ background: t.card }}>
        <TextRow
          icon={Lock}
          label={lang(lost ? "UI_MAPS_LOST_MODE_ON" : "UI_MAPS_MARK_LOST")}
          danger={!lost}
          onClick={onLostMode}
          trailing={
            <span className="shrink-0 text-[calc(var(--u)*12)] font-normal" style={{ color: lost ? t.danger : t.muted }}>
              {lang(lost ? "UI_MAPS_ON" : "UI_MAPS_OFF")}
            </span>
          }
        />
        {lost && (
          <div className="px-[calc(var(--u)*14)] pb-[calc(var(--u)*12)]">
            <p className="line-clamp-3 text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] break-words" style={{ color: t.text }}>
              “{lost.message}”
            </p>
            {lost.number && (
              <p className="mt-[calc(var(--u)*4)] text-[calc(var(--u)*12)] tabular-nums" style={{ color: t.muted }}>
                {formatPhoneNumber(lost.number)}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
