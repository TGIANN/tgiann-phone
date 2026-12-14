import { Smartphone } from "lucide-react";
import type { PhoneDevice } from "@/types/maps";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/common/EmptyState";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import DeviceRow, { DEVICE_ROW_H } from "@/components/apps/maps/find/devices/DeviceRow";

interface DeviceListProps {
  devices: PhoneDevice[];
  loaded: boolean;
  now: number;
  onOpen: (deviceId: string) => void;
}

/** Every phone bound to the account, this one first. */
export default function DeviceList({ devices, loaded, now, onOpen }: DeviceListProps) {
  const t = useFindTheme();
  const lang = useLang();
  const sorted = [...devices].sort((a, b) => Number(b.isThis) - Number(a.isThis) || Number(b.online) - Number(a.online) || a.label.localeCompare(b.label));

  return (
    <VirtualList
      items={sorted}
      estimateSize={DEVICE_ROW_H}
      paddingEnd={12}
      loading={!loaded}
      getItemKey={(d) => d.deviceId}
      renderItem={(device) => <DeviceRow device={device} now={now} onOpen={onOpen} />}
      empty={<EmptyState icon={Smartphone} theme={t.empty} size="md" title={lang("UI_MAPS_DEVICES_EMPTY")} desc={lang("UI_MAPS_DEVICES_EMPTY_DESC")} className="pt-[calc(var(--u)*40)]" />}
      className="absolute inset-0 px-[calc(var(--u)*6)]"
    />
  );
}
