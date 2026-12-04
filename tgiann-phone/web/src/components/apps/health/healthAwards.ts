import {
  faBicycle,
  faFire,
  faHeartPulse,
  faPersonRunning,
  faPersonSwimming,
  faPersonWalking,
  faRoad,
  faStairs,
  faStar,
  faTrophy,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export type MedalShape = "circle" | "hexagon" | "shield" | "octagon";
export type AwardGroup = "daily" | "streaks" | "lifetime";

export interface AwardDef {
  id: string;
  group: AwardGroup;
  shape: MedalShape;
  /** Gradient top / bottom. */
  from: string;
  to: string;
  icon?: IconDefinition;
  /** Short text on the medal instead of (or under) the icon. */
  text?: string;
}

/** Earned state from the server: count, first and last time (ms). */
export interface AwardState {
  count: number;
  first: number;
  last: number;
}

const RED = ["#ff5b84", "#c4113f"] as const;
const ORANGE = ["#ffb35c", "#e0560f"] as const;
const BLUE = ["#6cc4ff", "#1662d6"] as const;

/** Every award, in the order the gallery shows them (ids match server/healthAwards.lua). */
export const AWARDS: AwardDef[] = [
  { id: "first_move", group: "daily", shape: "circle", from: RED[0], to: RED[1], icon: faFire },
  { id: "first_exercise", group: "daily", shape: "circle", from: "#c4f25a", to: "#4f9e12", icon: faPersonRunning },
  { id: "first_stand", group: "daily", shape: "circle", from: "#7ff3f6", to: "#0f9fb8", icon: faPersonWalking },
  { id: "perfect_day", group: "daily", shape: "hexagon", from: "#ffe27a", to: "#e38a00", icon: faStar },
  { id: "double_move", group: "daily", shape: "hexagon", from: RED[0], to: RED[1], text: "200%" },
  { id: "triple_move", group: "daily", shape: "hexagon", from: "#ff8a5b", to: "#b3122f", text: "300%" },
  { id: "move_record", group: "daily", shape: "octagon", from: "#ffe27a", to: "#c46a00", icon: faTrophy },
  { id: "steps_10k", group: "daily", shape: "circle", from: ORANGE[0], to: ORANGE[1], text: "10K" },
  { id: "steps_20k", group: "daily", shape: "circle", from: "#ffd36b", to: "#d9480f", text: "20K" },
  { id: "heart_180", group: "daily", shape: "circle", from: "#ff7aa8", to: "#d10f52", icon: faHeartPulse },
  { id: "move_streak_7", group: "streaks", shape: "shield", from: RED[0], to: RED[1], text: "7" },
  { id: "move_streak_30", group: "streaks", shape: "shield", from: "#ff7a9e", to: "#9e0e34", text: "30" },
  { id: "move_streak_100", group: "streaks", shape: "shield", from: "#ffd36b", to: "#b4123a", text: "100" },
  { id: "perfect_week", group: "streaks", shape: "shield", from: "#c79bff", to: "#5b2bd1", icon: faStar, text: "7" },
  { id: "steps_100k", group: "lifetime", shape: "hexagon", from: ORANGE[0], to: ORANGE[1], text: "100K" },
  { id: "steps_1m", group: "lifetime", shape: "octagon", from: "#ffe27a", to: "#d9480f", text: "1M" },
  { id: "walk_marathon", group: "lifetime", shape: "shield", from: BLUE[0], to: BLUE[1], icon: faRoad, text: "42K" },
  { id: "walk_500k", group: "lifetime", shape: "octagon", from: "#8fd6ff", to: "#123f9e", icon: faRoad, text: "500" },
  { id: "cycle_100k", group: "lifetime", shape: "circle", from: "#6ff0c9", to: "#0d8a6a", icon: faBicycle },
  { id: "swim_5k", group: "lifetime", shape: "circle", from: BLUE[0], to: "#0b4fa8", icon: faPersonSwimming },
  { id: "floors_100", group: "lifetime", shape: "hexagon", from: "#e3b98a", to: "#8a4f1d", icon: faStairs, text: "100" },
  { id: "floors_1000", group: "lifetime", shape: "octagon", from: "#f0d2a8", to: "#6b3410", icon: faStairs, text: "1K" },
];

export const AWARD_GROUPS: AwardGroup[] = ["daily", "streaks", "lifetime"];
