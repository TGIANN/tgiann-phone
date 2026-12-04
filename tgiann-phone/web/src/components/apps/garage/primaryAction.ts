import { ConciergeBell, LocateFixed, Navigation, type LucideIcon } from "lucide-react";
import type { PrimaryKind } from "@/components/apps/garage/useVehicleActions";

export interface PrimaryMeta {
  icon: LucideIcon;
  /** Short verb for the card button tooltip. */
  short: string;
  /** Full label for the sticky bottom button. */
  long: string;
}

export const PRIMARY_META: Record<PrimaryKind, PrimaryMeta> = {
  valet: { icon: ConciergeBell, short: "UI_GARAGE_QUICK_VALET", long: "UI_GARAGE_PRIMARY_VALET" },
  locate: { icon: LocateFixed, short: "UI_GARAGE_QUICK_LOCATE", long: "UI_GARAGE_PRIMARY_LOCATE" },
  garage: { icon: Navigation, short: "UI_GARAGE_QUICK_GARAGE", long: "UI_GARAGE_PRIMARY_GARAGE" },
  impound: { icon: Navigation, short: "UI_GARAGE_QUICK_IMPOUND", long: "UI_GARAGE_PRIMARY_IMPOUND" },
};
