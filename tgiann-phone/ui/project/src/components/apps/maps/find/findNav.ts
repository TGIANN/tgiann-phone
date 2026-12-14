import type { FindIntent } from "@/lib/maps/findIntent";

export type FindSection = "people" | "devices" | "me";
export type FindCard = { kind: "person"; number: string } | { kind: "device"; deviceId: string } | null;

/** Where the Find panel is: section, open card, request to point at. */
export interface FindNav {
  section: FindSection;
  card: FindCard;
  highlight: number | null;
}

export const FIND_START: FindNav = { section: "people", card: null, highlight: null };

/** Maps notification tap (`{ number?, request? }`) → panel state. */
export function navFromIntent(intent: FindIntent): FindNav {
  if (typeof intent.request === "number") return { section: "people", card: null, highlight: intent.request };
  if (intent.number) return { section: "people", card: { kind: "person", number: intent.number }, highlight: null };
  return FIND_START;
}

/** Marker `onClickAction` of the people / devices layers ("find:person:<number>", "find:device:<id>"). */
export function navFromMarker(action: string | undefined): FindNav | null {
  if (!action) return null;
  const [scope, kind, ...rest] = action.split(":");
  const id = rest.join(":");
  if (scope !== "find" || !id) return null;
  if (kind === "person") return { section: "people", card: { kind: "person", number: id }, highlight: null };
  if (kind === "device") return { section: "devices", card: { kind: "device", deviceId: id }, highlight: null };
  return null;
}
