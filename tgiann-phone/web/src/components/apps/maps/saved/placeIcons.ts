import { Briefcase, Car, Coffee, Dumbbell, Flag, House, MapPin, Star, Utensils, type LucideIcon } from "lucide-react";

export interface PlaceIcon {
  icon: LucideIcon;
  color: string;
}

interface SavedIcon extends PlaceIcon {
  /** Tooltip lang key. */
  label: string;
}

/** Icons a saved place can wear; keys are lucide names, the map's marker layer resolves them the same way. */
export const SAVED_ICONS: Record<string, SavedIcon> = {
  "map-pin": { icon: MapPin, color: "#0089ff", label: "UI_MAPS_ICON_PIN" },
  home: { icon: House, color: "#34c759", label: "UI_MAPS_ICON_HOME" },
  briefcase: { icon: Briefcase, color: "#8e5cf7", label: "UI_MAPS_ICON_WORK" },
  star: { icon: Star, color: "#ff9f0a", label: "UI_MAPS_ICON_STAR" },
  car: { icon: Car, color: "#0ea5e9", label: "UI_MAPS_ICON_CAR" },
  flag: { icon: Flag, color: "#ff375f", label: "UI_MAPS_ICON_FLAG" },
  coffee: { icon: Coffee, color: "#a2845e", label: "UI_MAPS_ICON_COFFEE" },
  utensils: { icon: Utensils, color: "#ff6b3d", label: "UI_MAPS_ICON_FOOD" },
  dumbbell: { icon: Dumbbell, color: "#5e5ce6", label: "UI_MAPS_ICON_GYM" },
};

export const SAVED_ICON_KEYS = Object.keys(SAVED_ICONS);
export const DEFAULT_SAVED_ICON = "map-pin";

export const savedIcon = (key?: string): SavedIcon => SAVED_ICONS[key ?? ""] ?? SAVED_ICONS[DEFAULT_SAVED_ICON];
