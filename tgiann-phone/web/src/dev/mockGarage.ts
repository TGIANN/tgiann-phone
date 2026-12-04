import type { GarageListResult, PhoneVehicle, ShareEntry, VehicleLabel } from "@/components/apps/garage/garageTypes";
import { MOCK_CONTACTS_LIST } from "@/dev/mockNui";

/** Browser-only state behind the Garage (S) callbacks: a fleet with every state. */
const DEV = __PHONE_MOCK__;
const MIN = 60_000;

/** Local copies of a few tgiann-vehicle-images files, served raw by the dev server (never bundled): the cfx-nui host does not exist in the browser. */
// The website demo copies the images next to its page
const DEV_IMAGE_URL = import.meta.env.MODE === "demo" ? "garage-images/%s.webp" : "/src/dev/garageImages/%s.webp";

const LEGION = { key: "legion", label: "Legion Square", x: 215, y: -810 };
const PILLBOX = { key: "pillbox", label: "Pillbox Hill", x: 275, y: -345 };
const MIRROR = { key: "mirror", label: "Mirror Park", x: 1035, y: -765 };
const IMPOUND = { key: "impound", label: "Mission Row Impound", x: 409, y: -1623 };
const DEPOT = { key: "depot", label: "Davis Depot", x: 170, y: -1720 };

const vehicle = (v: Partial<PhoneVehicle> & Pick<PhoneVehicle, "plate" | "model" | "state">): PhoneVehicle => ({
  hash: 0,
  fuel: 70,
  engine: 90,
  body: 90,
  favorite: false,
  ...v,
});

const fleet: PhoneVehicle[] = [
  vehicle({ plate: "46EEK572", model: "zentorno", label: "Zentorno", brand: "Pegassi", class: "Super", state: "garaged", garage: LEGION, fuel: 82, engine: 97, body: 95, tank: 100, mileage: 4312, insurance: { daysLeft: 12, towing: 1 }, nickname: "Night Fury", favorite: true, colors: { primary: [22, 22, 24] }, sharedWith: [{ cid: "CID4", name: "Ayla Kaya" }] }),
  vehicle({ plate: "12SUL771", model: "sultan", label: "Sultan", brand: "Karin", class: "Sports", state: "out", fuel: 46, engine: 71, body: 64, mileage: 22150, insurance: { daysLeft: 3, towing: 0 }, colors: { primary: [28, 92, 205] } }),
  vehicle({ plate: "88ELG204", model: "elegy", label: "Elegy Retro Custom", brand: "Annis", class: "Sports", state: "garaged", garage: PILLBOX, fuel: 14, engine: 58, body: 81, mileage: 61020, colors: { primary: [196, 34, 40] } }),
  vehicle({ plate: "07BUF330", model: "buffalo", label: "Buffalo", brand: "Bravado", class: "Sports", state: "impounded", fuel: 64, engine: 88, body: 41, impound: { reason: "Parked on the sidewalk", fee: 850, until: Date.now() + 42 * MIN, garage: IMPOUND }, colors: { primary: [236, 236, 232] } }),
  vehicle({ plate: "51DOM918", model: "dominator", label: "Dominator", brand: "Vapid", class: "Muscle", state: "garaged", garage: MIRROR, fuel: 90, engine: 100, body: 100, shared: { owner: "Marlo Keane" }, colors: { primary: [255, 128, 0] } }),
  vehicle({ plate: "33TTT020", model: "t20", label: "T20", brand: "Progen", class: "Super", state: "out", fuel: 71, engine: 93, body: 88, mileage: 1580, favorite: true, colors: { primary: [64, 190, 112] } }),
  vehicle({ plate: "90KUR555", model: "kuruma", label: "Kuruma", brand: "Karin", class: "Sports", state: "impounded", fuel: 32, engine: 40, body: 22, impound: { fee: 500, garage: DEPOT }, colors: { primary: [120, 124, 130] } }),
  vehicle({ plate: "62BAL410", model: "baller", hash: 634118882, state: "garaged", garage: LEGION, fuel: 55, engine: 83, body: 77, mileage: 38800, colors: { primary: [18, 18, 18] } }),
  vehicle({ plate: "19BAT001", model: "bati", label: "Bati 801", brand: "Pegassi", class: "Motorcycles", state: "out", fuel: 90, engine: 99, body: 97, shared: { owner: "Deniz Aksoy" }, colors: { primary: [210, 20, 30] } }),
  vehicle({ plate: "71ADR777", model: "adder", label: "Adder", brand: "Truffade", class: "Super", state: "garaged", garage: PILLBOX, fuel: 100, engine: 100, body: 100, tank: 100, mileage: 820, favorite: true, sharedWith: [{ cid: "CID2", name: "Lumi Vega" }, { cid: "CID3", name: "Deniz Aksoy" }] }),
];

const OUT_SPOTS: Record<string, [number, number]> = { "12SUL771": [-620, -290], "33TTT020": [1180, 2650], "19BAT001": [-1290, -1120] };
const contactName = (number: string) => MOCK_CONTACTS_LIST?.contacts?.find((c) => c.number === number)?.name ?? `Citizen ${number.slice(-4)}`;

let cooldownUntil = 0;

const str = (v: unknown) => (typeof v === "string" ? v : "");
const find = (plate: unknown) => fleet.find((v) => v.plate === str(plate));
const copy = (v: PhoneVehicle): PhoneVehicle => ({ ...v, sharedWith: v.sharedWith?.map((s) => ({ ...s })) });

function list(): GarageListResult {
  return {
    vehicles: fleet.map(copy),
    valet: { enabled: true, base: 150, perKm: 40, cooldownLeft: Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000)) },
    remote: { enabled: true, range: 60, actions: { lock: true, lights: true, engine: true } },
    share: { enabled: true },
    imageUrl: DEV_IMAGE_URL,
  };
}

function locate(v: PhoneVehicle | undefined) {
  if (!v) return { ok: false, error: "not_found" };
  if (v.state === "out") {
    const [x, y] = OUT_SPOTS[v.plate] ?? [0, 0];
    return { ok: true, x, y, live: true };
  }
  const place = v.state === "impounded" ? v.impound?.garage : v.garage;
  return place ? { ok: true, x: place.x, y: place.y, live: false, label: place.label } : { ok: false, error: "not_found" };
}

function valet(v: PhoneVehicle | undefined) {
  if (!v) return { ok: false, error: "not_found" };
  if (v.state === "out") return { ok: false, error: "already_out" };
  if (v.state === "impounded") return { ok: false, error: "impounded" };
  if (Date.now() < cooldownUntil) return { ok: false, error: "cooldown" };
  if (v.model === "elegy") return { ok: false, error: "no_money" };
  v.state = "out";
  OUT_SPOTS[v.plate] = [-260, -960];
  v.garage = undefined;
  cooldownUntil = Date.now() + 5 * MIN;
  return { ok: true, charged: 246 };
}

function remote(v: PhoneVehicle | undefined) {
  if (!v) return { ok: false, error: "not_found" };
  if (v.state !== "out") return { ok: false, error: "not_spawned" };
  if (v.plate === "33TTT020") return { ok: false, error: "too_far" };
  return { ok: true };
}

function shares(v: PhoneVehicle | undefined): { ok: boolean; list?: ShareEntry[]; error?: string } {
  return v ? { ok: true, list: (v.sharedWith ?? []).map((s) => ({ ...s })) } : { ok: false, error: "not_found" };
}

function share(v: PhoneVehicle | undefined, number: string) {
  if (!v) return { ok: false, error: "not_found" };
  if (number === "5551230142") return { ok: false, error: "self" };
  if (number.length < 7) return { ok: false, error: "no_target" };
  const name = contactName(number);
  const cid = `CID-${number}`;
  v.sharedWith = [...(v.sharedWith ?? []).filter((s) => s.cid !== cid), { cid, name }];
  return { ok: true };
}

const LABELS: Record<number, VehicleLabel> = { 634118882: { label: "Baller", brand: "Gallivanter", class: "SUVs" } };

/** Answers a Garage NUI callback in browser mode. */
export function mockGarage(name: string, data: Record<string, unknown>): unknown {
  if (!DEV) return undefined;
  const v = find(data.plate);
  switch (name) {
    case "garageList":
      return list();
    case "garageLocate":
      return locate(v);
    case "garageValetQuote":
      if (!v) return { ok: false, error: "not_found" };
      if (v.state !== "garaged") return { ok: false, error: v.state === "out" ? "already_out" : "impounded" };
      return { ok: true, price: v.model === "elegy" ? 9_999_999 : 246, distance: 2400 };
    case "garageValet":
      return valet(v);
    case "garageRemote":
      return remote(v);
    case "garageSetMeta":
      if (!v) return { ok: false, error: "not_found" };
      if (typeof data.nickname === "string") v.nickname = data.nickname.trim().slice(0, 30) || undefined;
      if (typeof data.favorite === "boolean") v.favorite = data.favorite;
      return { ok: true };
    case "garageShares":
      return shares(v);
    case "garageShare":
      return share(v, str(data.number).replace(/\D/g, ""));
    case "garageUnshare":
      if (!v) return { ok: false, error: "not_found" };
      v.sharedWith = (v.sharedWith ?? []).filter((s) => s.cid !== str(data.cid));
      return { ok: true };
    case "garageLabels":
      return Object.fromEntries(((data.hashes as number[]) ?? []).filter((h) => LABELS[h]).map((h) => [h, LABELS[h]]));
    default:
      return undefined;
  }
}
