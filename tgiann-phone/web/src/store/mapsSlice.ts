import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { MapMarker, MapPlace, MapPosition, MapSelection, MapStyle, MapsBootResult, MapsTab, PostalEntry, RouteInfo } from "@/types/maps";

/** Server-side cap on a Lost Mode message, whatever the config says. */
const LOST_MESSAGE_LIMIT = 160;

export interface MapsFocus {
  x: number;
  y: number;
  zoom?: number;
  /** Bumped on every request so the same point can be focused twice. */
  seq: number;
}

export interface MapsState {
  /** null = follow the phone theme. */
  style: MapStyle | null;
  position: MapPosition | null;
  route: RouteInfo;
  /** Server places (config, game blips) + script pins. */
  places: MapPlace[];
  postals: PostalEntry[];
  tileUrl: string | null;
  maxNativeZoom: number;
  lostModeMessageMax: number;
  selected: MapSelection | null;
  tab: MapsTab;
  /** Marker layers by name ("saved", "people", "devices", ...). */
  markers: Record<string, MapMarker[]>;
  focus: MapsFocus | null;
}

const initialState: MapsState = {
  style: null,
  position: null,
  route: { active: false },
  places: [],
  postals: [],
  tileUrl: null,
  maxNativeZoom: 5,
  lostModeMessageMax: 120,
  selected: null,
  tab: "explore",
  markers: {},
  focus: null,
};

const slice = createSlice({
  name: "maps",
  initialState,
  reducers: {
    setMapsBoot: (s, a: PayloadAction<MapsBootResult>) => {
      const boot = a.payload;
      s.position = boot.position ?? s.position;
      s.places = Array.isArray(boot.places) ? boot.places : [];
      s.postals = Array.isArray(boot.postals) ? boot.postals : [];
      s.tileUrl = boot.tileUrl ?? null;
      s.maxNativeZoom = typeof boot.maxNativeZoom === "number" ? boot.maxNativeZoom : 5;
      if (typeof boot.lostModeMessageMax === "number" && boot.lostModeMessageMax > 0) s.lostModeMessageMax = Math.min(Math.floor(boot.lostModeMessageMax), LOST_MESSAGE_LIMIT);
      if (boot.waypoint) {
        if (!s.route.active || s.route.x !== boot.waypoint.x || s.route.y !== boot.waypoint.y) s.route = { active: true, x: boot.waypoint.x, y: boot.waypoint.y };
      } else {
        s.route = { active: false };
      }
    },
    setPosition: (s, a: PayloadAction<MapPosition>) => {
      s.position = a.payload;
    },
    setRoute: (s, a: PayloadAction<RouteInfo>) => {
      s.route = a.payload.active ? a.payload : { active: false, arrived: a.payload.arrived };
    },
    /** Fresh server places; script pins stay (they arrive through setPins). */
    setPlaces: (s, a: PayloadAction<MapPlace[]>) => {
      const fresh = Array.isArray(a.payload) ? a.payload.filter((place) => place.source !== "pin") : [];
      s.places = [...fresh, ...s.places.filter((place) => place.source === "pin")];
    },
    setPins: (s, a: PayloadAction<MapPlace[]>) => {
      s.places = [...s.places.filter((place) => place.source !== "pin"), ...(Array.isArray(a.payload) ? a.payload : [])];
    },
    setSelected: (s, a: PayloadAction<MapSelection | null>) => {
      s.selected = a.payload;
    },
    setMapsTab: (s, a: PayloadAction<MapsTab>) => {
      s.tab = a.payload;
    },
    setMarkers: (s, a: PayloadAction<{ layer: string; markers: MapMarker[] }>) => {
      s.markers[a.payload.layer] = a.payload.markers;
    },
    focusMap: (s, a: PayloadAction<{ x: number; y: number; zoom?: number }>) => {
      s.focus = { ...a.payload, seq: (s.focus?.seq ?? 0) + 1 };
    },
    setMapStyle: (s, a: PayloadAction<MapStyle | null>) => {
      s.style = a.payload;
    },
  },
});

export const { setMapsBoot, setPosition, setRoute, setPlaces, setPins, setSelected, setMapsTab, setMarkers, focusMap, setMapStyle } = slice.actions;
export default slice.reducer;
