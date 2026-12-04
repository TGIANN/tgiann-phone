import { ConciergeBell, LocateFixed, Navigation, Users } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import RoundAction from "@/components/apps/garage/tiles/RoundAction";
import { useGarage } from "@/components/apps/garage/garageStore";
import { useNow } from "@/components/apps/garage/useNow";
import { clockLeft } from "@/components/apps/garage/vehicleText";
import type { useVehicleActions } from "@/components/apps/garage/useVehicleActions";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle } from "@/components/apps/garage/garageTypes";

interface QuickActionsProps {
  v: PhoneVehicle;
  t: GarageTheme;
  actions: ReturnType<typeof useVehicleActions>;
}

/** Locate, GPS, Valet and Share in one row; an action that does not fit the state stays visible with the reason in its tooltip. */
export default function QuickActions({ v, t, actions }: QuickActionsProps) {
  const lang = useLang();
  const valet = useGarage((s) => s.valet);
  const shareEnabled = useGarage((s) => s.shareEnabled);
  const cooldownUntil = useGarage((s) => s.cooldownUntil);
  const now = useNow(cooldownUntil);
  const cooldown = Math.max(0, (cooldownUntil - now) / 1000);

  const valetBlock =
    v.state === "out" ? lang("UI_GARAGE_VALET_BLOCK_OUT") : v.state === "impounded" ? lang("UI_GARAGE_VALET_BLOCK_IMPOUNDED") : cooldown > 0 ? lang("UI_GARAGE_VALET_BLOCK_COOLDOWN", clockLeft(cooldown)) : null;
  const shareBlock = v.shared ? lang("UI_GARAGE_SHARE_BLOCK_NOT_OWNER") : null;
  const routeHint = v.state === "impounded" ? "UI_GARAGE_ROUTE_IMPOUND_HINT" : v.state === "garaged" ? "UI_GARAGE_ROUTE_GARAGE_HINT" : "UI_GARAGE_ROUTE_HINT";

  return (
    <div className="flex items-start px-[calc(var(--u)*16)]">
      <RoundAction icon={LocateFixed} label={lang("UI_GARAGE_ACTION_LOCATE")} hint={lang("UI_GARAGE_LOCATE_HINT")} busy={actions.busy === "locate"} onPress={() => void actions.locate()} t={t} />
      <RoundAction icon={Navigation} label={lang("UI_GARAGE_ACTION_ROUTE")} hint={lang(routeHint)} busy={actions.busy === "route"} onPress={() => void actions.route()} t={t} />
      {valet?.enabled && (
        <RoundAction icon={ConciergeBell} label={lang("UI_GARAGE_ACTION_VALET")} hint={valetBlock ?? lang("UI_GARAGE_VALET_HINT")} disabled={valetBlock !== null} onPress={() => actions.openSheet("valet")} t={t} />
      )}
      {shareEnabled && (
        <RoundAction icon={Users} label={lang("UI_GARAGE_ACTION_SHARE")} hint={shareBlock ?? lang("UI_GARAGE_SHARE_HINT")} disabled={shareBlock !== null} onPress={() => actions.openSheet("share")} t={t} />
      )}
    </div>
  );
}
