import type { CSSProperties } from "react";
import { ChevronRight, Smartphone } from "lucide-react";
import type { PhoneDevice } from "@/types/maps";
import { useLang } from "@/hooks/useLang";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { useDevicePlace } from "@/components/apps/maps/find/devices/useDevicePlace";
import { timeAgo } from "@/components/apps/maps/find/findFormat";

export const DEVICE_ROW_H = 64;

/** Device list row: phone glyph (red while in Lost Mode), label + tags, where it is, how fresh. */
export default function DeviceRow({ device, now, onOpen }: { device: PhoneDevice; now: number; onOpen: (deviceId: string) => void }) {
  const t = useFindTheme();
  const lang = useLang();
  const { place } = useDevicePlace(device, now);
  const age = device.online ? lang("UI_MAPS_NOW") : device.updatedAt ? timeAgo(device.updatedAt, lang, now) : lang("UI_MAPS_OFFLINE");
  const lost = device.lostMode != null;

  return (
    <button
      type="button"
      onClick={() => onOpen(device.deviceId)}
      className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] px-[calc(var(--u)*10)] text-left outline-none transition duration-150 hover:bg-[var(--row-hover)] active:scale-98"
      style={{ height: `calc(var(--u) * ${DEVICE_ROW_H})`, "--row-hover": t.card } as CSSProperties}
    >
      <span
        className="flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center rounded-full"
        style={{ background: lost ? "rgba(255,69,58,0.14)" : t.accentSoft, color: lost ? t.danger : t.accent, opacity: device.online ? 1 : 0.7 }}
      >
        <Smartphone className="w-[calc(var(--u)*21)]" strokeWidth={2} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-[calc(var(--u)*6)]">
          <span className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*21)] font-semibold" style={{ color: t.text }}>
            {device.label}
          </span>
          {device.isThis && (
            <span className="shrink-0 rounded-full px-[calc(var(--u)*7)] py-[calc(var(--u)*1)] text-[calc(var(--u)*11)] font-semibold" style={{ background: t.accentSoft, color: t.accent }}>
              {lang("UI_MAPS_THIS_PHONE")}
            </span>
          )}
          {lost && (
            <span className="shrink-0 rounded-full px-[calc(var(--u)*7)] py-[calc(var(--u)*1)] text-[calc(var(--u)*11)] font-semibold" style={{ background: "rgba(255,69,58,0.14)", color: t.danger }}>
              {lang("UI_MAPS_LOST")}
            </span>
          )}
        </span>
        <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
          {place}
        </span>
      </span>
      <span className="shrink-0 text-[calc(var(--u)*12)] whitespace-nowrap" style={{ color: device.online ? t.success : t.muted }}>
        {age}
      </span>
      <ChevronRight className="w-[calc(var(--u)*16)] shrink-0" style={{ color: t.muted }} strokeWidth={2.2} />
    </button>
  );
}
