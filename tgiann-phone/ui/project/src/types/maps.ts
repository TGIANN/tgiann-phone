export type MapStyle = "day" | "night";

export interface MapPoint {
  x: number;
  y: number;
}

export interface MapPosition extends MapPoint {
  heading: number;
  street?: string;
  zone?: string;
  postal?: string;
  speed?: number;
}

export interface MapPlace {
  id: string;
  name: string;
  x: number;
  y: number;
  category?: string;
  description?: string;
  /** Lucide icon name, an image url or "blip:<radar sprite name>". */
  icon?: string;
  /** Blip colour, hex. */
  color?: string;
  source: "blip" | "pin" | "saved" | "postal";
}

export interface SavedPlace {
  id: number;
  name: string;
  x: number;
  y: number;
  icon?: string;
  note?: string;
  createdAt: number;
}

export type RouteTurn = "left" | "right" | "straight" | "uturn";

export interface RouteInfo {
  active: boolean;
  x?: number;
  y?: number;
  /** Road distance in metres. */
  distance?: number;
  approximate?: boolean;
  /** Seconds. */
  eta?: number;
  street?: string;
  turn?: RouteTurn | null;
  /** Metres. */
  turnDistance?: number;
  arrived?: boolean;
  /** [x, y] points along the game's GPS route (roads); missing = straight line. */
  path?: [number, number][];
  pathId?: number;
}

export interface LocationShare {
  id: number;
  number: string;
  name?: string;
  avatarUrl?: string;
  expiresAt: number | null;
  since: number;
}

export interface ShareRequest {
  id: number;
  number: string;
  name?: string;
  avatarUrl?: string;
  time: number;
}

export interface PersonLocation {
  number: string;
  x: number;
  y: number;
  heading?: number;
  updatedAt: number;
  online: boolean;
}

export interface PhoneDevice {
  deviceId: string;
  label: string;
  isThis: boolean;
  online: boolean;
  x?: number;
  y?: number;
  updatedAt?: number;
  lostMode: { message: string; number?: string } | null;
}

export interface ChatLocationAttachment {
  kind: "location";
  x: number;
  y: number;
  label?: string;
}

export type MapMarkerKind = "place" | "saved" | "person" | "device" | "pin";

export interface MapMarker {
  id: string;
  x: number;
  y: number;
  kind: MapMarkerKind;
  label?: string;
  avatarUrl?: string;
  icon?: string;
  color?: string;
  /** Handled by the layer owner through `subscribeMarkerClick`; without it a click selects the point. */
  onClickAction?: string;
}

/** A map point picked for the place card: a known place or a bare point with an optional label. `marker`: the point
 *  is a marker that moves on its own (the player), so it is highlighted instead of getting a pin. */
export type MapSelection = MapPlace | (MapPoint & { label?: string; marker?: boolean });

export type MapsTab = "explore" | "saved" | "find";

export type PostalEntry = [code: string, x: number, y: number];

export interface MapsBootResult {
  position: MapPosition;
  waypoint: MapPoint | null;
  places: MapPlace[];
  postals: PostalEntry[];
  tileUrl: string | null;
  maxNativeZoom: number;
  styles: MapStyle[];
  maxSavedPlaces: number;
  lostModeMessageMax: number;
}

export interface MapPointInfo {
  street?: string;
  zone?: string;
  postal?: string;
}
