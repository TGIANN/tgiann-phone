import type { LocationShare, PersonLocation, PhoneDevice, SavedPlace, ShareRequest } from "@/types/maps";

/** Browser-only state behind the Maps (S) callbacks: saved places, sharing, devices. */
const HOUR = 3_600_000;
const now = () => Date.now();

let nextId = 100;

const saved: SavedPlace[] = [
  { id: 1, name: "Home", x: -1286, y: -1115, icon: "home", note: "Blue door, second floor", createdAt: now() - 30 * 86_400_000 },
  { id: 2, name: "Work", x: 150, y: -1040, icon: "briefcase", createdAt: now() - 12 * 86_400_000 },
  { id: 3, name: "Car meet spot", x: 1100, y: -780, icon: "car", note: "Fridays after 22:00", createdAt: now() - 3 * 86_400_000 },
  { id: 4, name: "Sandy safehouse", x: 1850, y: 3700, icon: "star", createdAt: now() - 86_400_000 },
];

const endOfDay = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 0);
  return d.getTime();
};

const expiryOf = (duration: string) => (duration === "1h" ? now() + HOUR : duration === "eod" ? endOfDay() : null);

const sharingWith: LocationShare[] = [
  { id: 11, number: "2125550101", expiresAt: null, since: now() - 5 * 86_400_000 },
  { id: 12, number: "7025550110", expiresAt: now() + 40 * 60_000, since: now() - 20 * 60_000 },
];

const sharedWithMe: LocationShare[] = [
  { id: 21, number: "2125550101", expiresAt: null, since: now() - 5 * 86_400_000 },
  { id: 22, number: "3105550102", expiresAt: endOfDay(), since: now() - 2 * HOUR },
  { id: 23, number: "9995550199", name: "Rhea Marsh", avatarUrl: "", expiresAt: null, since: now() - 9 * 86_400_000 },
];

const requests: ShareRequest[] = [{ id: 31, number: "4045550103", time: now() - 4 * 60_000 }, { id: 32, number: "8885550177", name: "Theo Vance", time: now() - 50 * 60_000 }];

const people: PersonLocation[] = [
  { number: "2125550101", x: 215, y: -910, heading: 90, updatedAt: now(), online: true },
  { number: "3105550102", x: -1600, y: -1050, heading: 180, updatedAt: now() - 60_000, online: true },
  { number: "9995550199", x: 1850, y: 3690, heading: 0, updatedAt: now() - 3 * HOUR, online: false },
];

const devices: PhoneDevice[] = [
  { deviceId: "DEV00001", label: "TGIANN Slate · 0001", isThis: true, online: true, x: 190, y: -930, updatedAt: now(), lostMode: null },
  { deviceId: "DEV00002", label: "Work phone · 0002", isThis: false, online: true, x: -1037, y: -2737, updatedAt: now(), lostMode: null },
  { deviceId: "DEV00003", label: "Old phone · 0003", isThis: false, online: false, x: -150, y: 6300, updatedAt: now() - 26 * HOUR, lostMode: { message: "This phone was lost, please call me", number: "5551230142" } },
];

let feed: number | null = null;

/** While Find watches, the "server" moves the online people a little every 3 s. */
function tickPeople() {
  for (const p of people) {
    if (!p.online) continue;
    const rad = ((p.heading ?? 0) * Math.PI) / 180;
    p.x += Math.sin(rad) * 18;
    p.y += Math.cos(rad) * 18;
    p.heading = ((p.heading ?? 0) + (Math.random() * 30 - 15) + 360) % 360;
    p.updatedAt = now();
  }
  const visible = people.filter((p) => sharedWithMe.some((s) => s.number === p.number));
  window.postMessage({ action: "mapsPeople", data: { people: visible.map((p) => ({ ...p })) } }, "*");
}

const setWatch = (on: boolean) => {
  if (on && feed === null) {
    window.setTimeout(tickPeople, 200);
    feed = window.setInterval(tickPeople, 3000);
  } else if (!on && feed !== null) {
    window.clearInterval(feed);
    feed = null;
  }
};

const sharesChanged = () => window.setTimeout(() => window.postMessage({ action: "mapsSharesChanged", data: {} }, "*"), 50);

type Data = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" ? v : NaN);

/** Result of one Maps (S) callback in browser mode. */
export function mockMapsFind(name: string, data: Data): unknown {
  switch (name) {
    case "mapsSavedList":
      return saved.map((p) => ({ ...p }));
    case "mapsSavedAdd": {
      if (saved.length >= 50) return { ok: false, error: "UI_MAPS_ERR_SAVED_LIMIT" };
      const place: SavedPlace = { id: nextId++, name: str(data.name).slice(0, 40), x: num(data.x), y: num(data.y), icon: str(data.icon) || undefined, note: str(data.note) || undefined, createdAt: now() };
      saved.unshift(place);
      return { ok: true, place: { ...place } };
    }
    case "mapsSavedUpdate": {
      const place = saved.find((p) => p.id === data.id);
      if (!place) return { ok: false };
      if (typeof data.name === "string") place.name = data.name.slice(0, 40);
      if (typeof data.icon === "string") place.icon = data.icon;
      if (typeof data.note === "string") place.note = data.note || undefined;
      return { ok: true, place: { ...place } };
    }
    case "mapsSavedDelete": {
      const i = saved.findIndex((p) => p.id === data.id);
      if (i >= 0) saved.splice(i, 1);
      return { ok: true };
    }
    case "mapsPeopleBoot":
      return { sharingWith: sharingWith.map((s) => ({ ...s })), sharedWithMe: sharedWithMe.map((s) => ({ ...s })), requests: requests.map((r) => ({ ...r })) };
    case "mapsShareStart": {
      const number = str(data.number).replace(/\D/g, "");
      if (number === "5551230142") return { ok: false, error: "UI_MAPS_ERR_SELF" };
      if (number.length < 7) return { ok: false, error: "UI_MAPS_ERR_NO_NUMBER" };
      const existing = sharingWith.find((s) => s.number === number);
      const share: LocationShare = existing ?? { id: nextId++, number, expiresAt: null, since: now() };
      share.expiresAt = expiryOf(str(data.duration));
      if (!existing) sharingWith.push(share);
      sharesChanged();
      return { ok: true, share: { ...share } };
    }
    case "mapsShareStop": {
      for (const list of [sharingWith, sharedWithMe]) {
        const i = list.findIndex((s) => s.id === data.id);
        if (i >= 0) list.splice(i, 1);
      }
      sharesChanged();
      return { ok: true };
    }
    case "mapsShareRequest": {
      const number = str(data.number).replace(/\D/g, "");
      if (number.length < 7) return { ok: false, error: "UI_MAPS_ERR_NO_NUMBER" };
      return { ok: true };
    }
    case "mapsShareRespond": {
      const i = requests.findIndex((r) => r.id === data.id);
      if (i < 0) return { ok: false, error: "UI_MAPS_ERR_FAILED" };
      const [request] = requests.splice(i, 1);
      if (data.accept === true) {
        const existing = sharingWith.find((s) => s.number === request.number);
        const share = existing ?? { id: nextId++, number: request.number, name: request.name, expiresAt: null, since: now() };
        share.expiresAt = expiryOf(str(data.duration));
        if (!existing) sharingWith.push(share);
      }
      sharesChanged();
      return { ok: true };
    }
    case "mapsPeopleWatch":
      setWatch(data.on === true);
      return { ok: true };
    case "mapsDevicesBoot":
      return devices.map((d) => ({ ...d, updatedAt: d.online ? now() : d.updatedAt }));
    case "mapsDevicePlaySound": {
      const device = devices.find((d) => d.deviceId === data.deviceId);
      return device?.online ? { ok: true } : { ok: false, error: "UI_MAPS_ERR_DEVICE_OFFLINE" };
    }
    case "mapsDeviceLostMode": {
      const device = devices.find((d) => d.deviceId === data.deviceId);
      if (!device) return { ok: false };
      device.lostMode = data.enabled === true ? { message: str(data.message).slice(0, 120), number: str(data.number) || undefined } : null;
      if (device.isThis) window.postMessage({ action: "lostModeChanged", data: { lostMode: device.lostMode } }, "*");
      return { ok: true };
    }
    default:
      return undefined;
  }
}
