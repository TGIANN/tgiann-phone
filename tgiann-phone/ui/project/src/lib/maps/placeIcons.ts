import {
  Anchor, Beer, Briefcase, Building2, Bus, Car, Church, Coffee, Crosshair, Dumbbell, Factory, Film, Flag, Flame, Fuel, Gamepad2, Gem, GraduationCap, Heart, Home, Hospital, Key, Landmark,
  MapPin, MapPinned, Music, Package, Pill, Plane, Scissors, Shield, Shirt, ShoppingBag, SquareParking, Star, Stethoscope, Store, Ticket, Train, Trees, Utensils, Warehouse, Waves, Wrench,
  type LucideIcon,
} from "lucide-react";

/** Place categories of config.maps.places; lang keys are UI_MAPS_CAT_<UPPER>. */
export const PLACE_CATEGORIES = ["health", "police", "fire", "gas", "bank", "shop", "food", "services", "entertainment", "transport", "government", "other"] as const;

/** Places without a category group under "other". */
export const OTHER_CATEGORY = "other";
export const placeCategory = (category: string | undefined): string => category || OTHER_CATEGORY;

const categoryRank = (category: string) => {
  const i = (PLACE_CATEGORIES as readonly string[]).indexOf(category);
  return i < 0 ? PLACE_CATEGORIES.length - 1 : i;
};

/** Distinct categories of the given places in the fixed order ("other" and unknown ones last). */
export function presentCategories(places: { category?: string }[]): string[] {
  const set = new Set(places.map((p) => placeCategory(p.category)));
  return [...set].sort((a, b) => categoryRank(a) - categoryRank(b) || a.localeCompare(b));
}

interface CategoryStyle {
  icon: LucideIcon;
  color: string;
}

const CATEGORY: Record<string, CategoryStyle> = {
  health: { icon: Hospital, color: "#ff3b30" },
  police: { icon: Shield, color: "#0a84ff" },
  fire: { icon: Flame, color: "#ff9500" },
  gas: { icon: Fuel, color: "#e0a800" },
  bank: { icon: Landmark, color: "#34c759" },
  shop: { icon: ShoppingBag, color: "#af52de" },
  food: { icon: Utensils, color: "#ff9f0a" },
  services: { icon: Wrench, color: "#8e8e93" },
  entertainment: { icon: Ticket, color: "#ff2d55" },
  transport: { icon: Plane, color: "#32ade6" },
  government: { icon: Building2, color: "#5856d6" },
  other: { icon: MapPinned, color: "#8e8e93" },
};

const FALLBACK: CategoryStyle = { icon: MapPin, color: "#0089ff" };

/** Lucide names places may use (config `icon`, pins); anything else falls back to the category icon. */
const NAMED: Record<string, LucideIcon> = {
  hospital: Hospital, shield: Shield, flame: Flame, fuel: Fuel, landmark: Landmark, "shopping-bag": ShoppingBag, utensils: Utensils, wrench: Wrench, ticket: Ticket, plane: Plane,
  "building-2": Building2, car: Car, "map-pin": MapPin, star: Star, home: Home, house: Home, briefcase: Briefcase, coffee: Coffee, beer: Beer, music: Music, dumbbell: Dumbbell,
  scissors: Scissors, shirt: Shirt, heart: Heart, anchor: Anchor, bus: Bus, train: Train, "gamepad-2": Gamepad2, film: Film, store: Store, pill: Pill, stethoscope: Stethoscope,
  gem: Gem, trees: Trees, waves: Waves, "square-parking": SquareParking, parking: SquareParking, warehouse: Warehouse, factory: Factory, church: Church,
  "graduation-cap": GraduationCap, flag: Flag, crosshair: Crosshair, package: Package, key: Key,
};

export const isImageIcon = (icon: string | undefined): boolean => !!icon && /^(https?:|nui:|data:image\/|\.\/|\/)/i.test(icon);

const BLIP_PREFIX = "blip:";

/** Radar sprite image of a "blip:<name>" icon (public/blips), else null. */
export function blipImage(icon: string | undefined): string | null {
  if (!icon || !icon.startsWith(BLIP_PREFIX)) return null;
  const name = icon.slice(BLIP_PREFIX.length).trim().toLowerCase();
  return /^[a-z0-9_]+$/.test(name) ? `./blips/${name}.webp` : null;
}

/** Glyph colour that reads on a bubble of the given fill: dark on very light blip colours. */
export function glyphOn(fill: string): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(fill)?.[1];
  if (!hex) return "#ffffff";
  const n = parseInt(hex, 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.78 ? "#1f2228" : "#ffffff";
}

/** Badge fill of a place: its blip colour, unless that is white-ish (the game's default), then the category colour. */
export function placeFill(color: string | undefined, category: string | undefined): string {
  return color && glyphOn(color) === "#ffffff" ? color : categoryStyle(category).color;
}

export const categoryStyle = (category: string | undefined): CategoryStyle => (category ? CATEGORY[category] : undefined) ?? FALLBACK;

/** Glyph for a place: its lucide `icon` when known, else its category's. */
export function placeGlyph(icon: string | undefined, category: string | undefined): LucideIcon {
  const named = icon && !isImageIcon(icon) ? NAMED[icon.toLowerCase()] : undefined;
  return named ?? categoryStyle(category).icon;
}

export const categoryLangKey = (category: string) => `UI_MAPS_CAT_${category.toUpperCase()}`;
