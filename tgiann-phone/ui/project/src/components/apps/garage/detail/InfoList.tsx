import { BadgeCheck, Briefcase, CarFront, ChevronRight, Copy, Gauge, Layers, MapPin, Milestone, Truck, Users, Warehouse } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { copyText } from "@/lib/clipboard";
import IconButton from "@/components/common/IconButton";
import InfoRow from "@/components/apps/garage/tiles/InfoRow";
import Section from "@/components/apps/garage/tiles/Section";
import { garageToast } from "@/components/apps/garage/useVehicleActions";
import { formatKm } from "@/components/apps/garage/vehicleText";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle } from "@/components/apps/garage/garageTypes";

interface InfoListProps {
  v: PhoneVehicle;
  model: string;
  cls?: string;
  t: GarageTheme;
  canShare: boolean;
  onShare: () => void;
}

/** The paperwork: where it is, plate, model, class, mileage, insurance and who else can drive it. */
export default function InfoList({ v, model, cls, t, canShare, onShare }: InfoListProps) {
  const lang = useLang();
  const where = v.state === "garaged" ? v.garage?.label ?? lang("UI_GARAGE_UNKNOWN_GARAGE") : v.state === "out" ? lang("UI_GARAGE_ON_THE_ROAD") : v.impound?.garage?.label ?? lang("UI_GARAGE_STATE_IMPOUNDED");
  const ins = v.insurance;
  const shared = v.sharedWith ?? [];
  const small = (label: string, onClick: () => void, icon: typeof Copy) => {
    const Icon = icon;
    return (
      <IconButton label={label} size={30} side="top" bg={t.control} color={t.muted} onClick={onClick}>
        <Icon className="size-[calc(var(--u)*14)]" strokeWidth={2.2} />
      </IconButton>
    );
  };

  return (
    <Section title={lang("UI_GARAGE_DETAILS")} t={t} pad={0}>
      <InfoRow icon={v.state === "garaged" ? Warehouse : MapPin} label={lang("UI_GARAGE_LOCATION")} value={where} t={t} divider={false} />
      <InfoRow
        icon={Layers}
        label={lang("UI_GARAGE_PLATE")}
        value={v.plate}
        t={t}
        action={small(lang("UI_GARAGE_COPY_PLATE"), () => {
          copyText(v.plate);
          garageToast(lang("UI_GARAGE_PLATE_COPIED", v.plate));
        }, Copy)}
      />
      <InfoRow icon={CarFront} label={lang("UI_GARAGE_MODEL")} value={model} t={t} />
      {cls && <InfoRow icon={Gauge} label={lang("UI_GARAGE_CLASS")} value={cls} t={t} />}
      {typeof v.mileage === "number" && <InfoRow icon={Milestone} label={lang("UI_GARAGE_MILEAGE")} value={lang("UI_GARAGE_KM", formatKm(v.mileage))} t={t} />}
      {ins && (
        <InfoRow
          icon={BadgeCheck}
          label={lang("UI_GARAGE_INSURANCE")}
          value={ins.daysLeft > 0 ? lang("UI_GARAGE_INSURANCE_DAYS", ins.daysLeft) : lang("UI_GARAGE_INSURANCE_NONE")}
          tone={ins.daysLeft > 3 ? t.state.garaged.fg : ins.daysLeft > 0 ? t.state.impounded.fg : t.danger}
          t={t}
        />
      )}
      {ins && <InfoRow icon={Truck} label={lang("UI_GARAGE_TOWING")} value={ins.towing} t={t} />}
      {v.job && <InfoRow icon={Briefcase} label={lang("UI_GARAGE_JOB")} value={v.job} t={t} />}
      {canShare && (
        <InfoRow
          icon={Users}
          label={lang("UI_GARAGE_SHARED_WITH")}
          value={shared.length === 0 ? lang("UI_GARAGE_SHARED_NOBODY") : shared.length === 1 ? shared[0].name : lang("UI_GARAGE_SHARED_COUNT", shared.length)}
          t={t}
          action={small(lang("UI_GARAGE_SHARE_ACCESS"), onShare, ChevronRight)}
        />
      )}
    </Section>
  );
}
