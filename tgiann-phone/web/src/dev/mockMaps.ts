import type { MapPlace, MapPoint, MapPointInfo, MapPosition, MapsBootResult, PostalEntry, RouteInfo, RouteTurn } from "@/types/maps";

/** Browser-mode Maps data: a few places, a postal subset, a player that drives around and a live route. Undefined in production builds. */
const DEV = __PHONE_MOCK__;

const blip = (n: number, sprite: string, name: string, category: string, color: string, x: number, y: number): MapPlace => ({ id: `blip:${sprite}:${n}`, name, category, color, x, y, icon: `blip:radar_${sprite}`, source: "blip" });

/** Game blips as the client scans them: generic names by type, the sprite as the icon, the blip colour. */
const PLACES: MapPlace[] = [
  blip(1, "hospital", "Hospital", "health", "#e03232", 298.6, -584.5),
  blip(2, "hospital", "Hospital", "health", "#e03232", -449.7, -340.6),
  blip(1, "police_station", "Police Station", "police", "#5da8e8", 428.2, -981.0),
  blip(1, "fire_station", "Fire Station", "fire", "#f08a2e", 204.0, -1646.0),
  blip(1, "garage", "Garage", "services", "#ffffff", 215.0, -810.0),
  blip(2, "garage", "Garage", "services", "#ffffff", -337.0, -136.0),
  blip(1, "car_mod_shop", "Los Santos Customs", "services", "#ffffff", -365.0, -131.0),
  blip(1, "clothes_store", "Clothing Store", "shop", "#ffffff", 72.3, -1399.1),
  blip(1, "barber", "Barber Shop", "shop", "#ffffff", -814.3, -183.8),
  blip(1, "gun_shop", "Ammu-Nation", "shop", "#ffffff", 22.0, -1107.0),
  blip(1, "crim_holdups", "24/7 Supermarket", "shop", "#72cc72", 25.7, -1347.3),
  blip(1, "bar", "Bar", "food", "#9b59b6", 128.0, -1286.0),
  blip(1, "casino", "Diamond Casino", "entertainment", "#72cc72", 925.0, 46.0),
  blip(1, "tattoo", "Tattoo Parlor", "shop", "#ffffff", 322.1, 180.4),
  blip(1, "airport", "Airport", "transport", "#ffffff", -1037.0, -2737.0),
  blip(1, "internet_cafe", "Internet Cafe", "other", "#f0c850", -1050.0, -230.0),
  blip(1, "not_a_real_sprite", "Unknown Blip", "other", "#8e8e93", -544.0, -204.0),
  { id: "pin:garage", name: "Legion Garage", category: "services", x: 190.0, y: -790.0, source: "pin", icon: "car" },
];

const POSTALS: PostalEntry[] = [
  ["7032", -1489.4, -190.9], ["7058", -1029.7, 157.4], ["7076", -269.9, 156.3], ["7094", 363.0, 267.4], ["7112", 422.6, -16.8],
  ["7130", 67.3, -61.0], ["7148", -506.9, 34.0], ["7187", -140.6, -129.5], ["7224", -1038.7, -405.9], ["7242", 39.3, -399.7],
  ["7278", -121.0, -415.9], ["7296", 737.3, -303.1], ["8023", -200.9, -643.6], ["8041", 462.9, -636.2], ["8059", -43.2, -842.3],
  ["8077", -695.2, -755.1], ["8132", -886.8, -861.1], ["8150", -336.9, -946.1], ["8168", 24.2, -1091.6], ["8186", 731.9, -760.5],
  ["8204", -1320.4, -1607.5], ["8240", -715.0, -1416.4], ["6071", -44.2, 922.2], ["6089", 198.6, 465.5], ["6179", -217.6, 297.1],
];

const STREETS = ["Vespucci Blvd", "San Andreas Ave", "Alta St", "Power St", "Elgin Ave", "Strawberry Ave", "Integrity Way", "Adam's Apple Blvd"];
const ZONES = ["Pillbox Hill", "Mission Row", "Downtown", "Little Seoul", "Textile City", "Legion Square"];
const TURNS: RouteTurn[] = ["right", "straight", "left", "straight"];
const HOME: MapPoint = { x: 195, y: -933 };
const DRIVE_SPEED = 22;
const ARRIVE_M = 25;

const hash = (x: number, y: number) => Math.abs(Math.round(x * 7 + y * 13));

function nearestPostal(point: MapPoint) {
  let best = POSTALS[0];
  let bestD = Infinity;
  for (const entry of POSTALS) {
    const d = Math.hypot(entry[1] - point.x, entry[2] - point.y);
    if (d < bestD) {
      bestD = d;
      best = entry;
    }
  }
  return best[0];
}

const infoAt = (point: MapPoint): MapPointInfo => ({ street: STREETS[hash(point.x, point.y) % STREETS.length], zone: ZONES[hash(point.y, point.x) % ZONES.length], postal: nearestPostal(point) });

let position: MapPosition = { ...HOME, heading: 30, ...infoAt(HOME), speed: 0 };
let waypoint: MapPoint | null = { x: 298.6, y: -584.5 };
let angle = 0;
let turnIndex = 0;

function step(dt: number) {
  let next: MapPoint;
  if (waypoint) {
    const dx = waypoint.x - position.x;
    const dy = waypoint.y - position.y;
    const d = Math.hypot(dx, dy);
    const move = Math.min(d, DRIVE_SPEED * dt);
    next = d < 0.1 ? position : { x: position.x + (dx / d) * move, y: position.y + (dy / d) * move };
  } else {
    angle += dt * 0.08;
    next = { x: HOME.x + Math.cos(angle) * 140, y: HOME.y + Math.sin(angle) * 140 };
  }
  const dx = next.x - position.x;
  const dy = next.y - position.y;
  const moved = Math.hypot(dx, dy);
  const heading = moved > 0.05 ? ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360 : position.heading;
  position = { ...next, heading, ...infoAt(next), speed: moved / dt };
}

function route(): RouteInfo {
  if (!waypoint) return { active: false };
  const straight = Math.hypot(waypoint.x - position.x, waypoint.y - position.y);
  if (straight < ARRIVE_M) {
    waypoint = null;
    return { active: false, arrived: true };
  }
  turnIndex = (turnIndex + 1) % (TURNS.length * 4);
  const distance = Math.round(straight * 1.3);
  return {
    active: true,
    x: waypoint.x,
    y: waypoint.y,
    distance,
    approximate: false,
    eta: Math.round(distance / Math.max(13.4, position.speed ?? 0)),
    street: position.street,
    turn: TURNS[Math.floor(turnIndex / 4)],
    turnDistance: Math.max(20, Math.round((distance % 400) / 10) * 10),
  };
}

export interface MockMapsStream {
  onPosition: (position: MapPosition) => void;
  onRoute: (route: RouteInfo) => void;
}

export const MOCK_MAPS = DEV
  ? {
      places: () => ({ places: PLACES }),
      boot: (): MapsBootResult => ({ position, waypoint, places: PLACES, postals: POSTALS, tileUrl: null, maxNativeZoom: 5, styles: ["day", "night"], maxSavedPlaces: 50, lostModeMessageMax: 120 }),
      setWaypoint: (point: MapPoint) => {
        waypoint = { x: point.x, y: point.y };
        return { ok: true };
      },
      clearWaypoint: () => {
        waypoint = null;
        return { ok: true };
      },
      infoAt,
      /** Position every 500 ms, route every 1000 ms, like the client loop. */
      stream: ({ onPosition, onRoute }: MockMapsStream) => {
        let ticks = 0;
        let hadRoute = waypoint !== null;
        const timer = window.setInterval(() => {
          step(0.5);
          onPosition(position);
          ticks += 1;
          if (ticks % 2 === 0 && (waypoint || hadRoute)) {
            const info = route();
            hadRoute = info.active;
            onRoute(info);
          }
        }, 500);
        return () => window.clearInterval(timer);
      },
    }
  : undefined;
