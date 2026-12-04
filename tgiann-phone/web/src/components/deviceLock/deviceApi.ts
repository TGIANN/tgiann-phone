import { fetchNui } from "@/lib/nui";
import type { PhoneStatePayload } from "@/types/phone";
import { mockDeviceEjectSim, mockDeviceErase, mockDeviceSignIn } from "@/dev/mockDevice";

export interface DeviceActionResult {
  ok: boolean;
  error?: string;
  state?: PhoneStatePayload;
}

export type DeviceAuthMode = "signIn" | "erase";

const AUTH_FAILED: DeviceActionResult = { ok: false, error: "UI_DEVICE_ACTION_FAILED" };
const EJECT_FAILED: DeviceActionResult = { ok: false, error: "UI_SIM_REMOVE_FAILED" };

export function deviceAuth(mode: DeviceAuthMode, password: string): Promise<DeviceActionResult> {
  const name = mode === "signIn" ? "deviceSignIn" : "deviceErase";
  const mockData = mode === "signIn" ? mockDeviceSignIn(password) : mockDeviceErase(password);
  return fetchNui<DeviceActionResult>(name, { password }, { mockData, mockDelay: 700 })
    .then((res) => res ?? AUTH_FAILED)
    .catch(() => AUTH_FAILED);
}

export function deviceEjectSim(): Promise<DeviceActionResult> {
  return fetchNui<DeviceActionResult>("deviceEjectSim", {}, { mockData: mockDeviceEjectSim(), mockDelay: 500 })
    .then((res) => res ?? EJECT_FAILED)
    .catch(() => EJECT_FAILED);
}
