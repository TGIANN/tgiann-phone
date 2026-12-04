import { MapPin, ShieldAlert, Users, Warehouse, type LucideIcon } from "lucide-react";
import type { VehicleState } from "@/components/apps/garage/garageTypes";

export const STATE_ICONS: Record<VehicleState | "shared", LucideIcon> = {
  garaged: Warehouse,
  out: MapPin,
  impounded: ShieldAlert,
  shared: Users,
};

export const STATE_LABELS: Record<VehicleState, string> = {
  garaged: "UI_GARAGE_STATE_GARAGED",
  out: "UI_GARAGE_STATE_OUT",
  impounded: "UI_GARAGE_STATE_IMPOUNDED",
};
