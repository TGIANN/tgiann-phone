import type { DeviceActionResult } from "@/components/deviceLock/deviceApi";
import { MOCK_PHONE_STATE } from "@/dev/mockNui";

const DEV = __PHONE_MOCK__;

/** Browser mode: this password passes, "limit" answers the rate limit, anything else is wrong. */
export const MOCK_DEVICE_PASSWORD = "123456";
const MOCK_LIMIT_PASSWORD = "limit";

const flags = { ejectFails: false };

function passwordError(password: string): DeviceActionResult | null {
  if (password === MOCK_LIMIT_PASSWORD) return { ok: false, error: "UI_SETUP_TOO_MANY_ATTEMPTS" };
  if (password !== MOCK_DEVICE_PASSWORD) return { ok: false, error: "UI_DEVICE_WRONG_PASSWORD" };
  return null;
}

export function mockDeviceSignIn(password: string): DeviceActionResult | undefined {
  if (!DEV || !MOCK_PHONE_STATE) return undefined;
  return passwordError(password) ?? { ok: true, state: { ...MOCK_PHONE_STATE, setupDone: true } };
}

export function mockDeviceErase(password: string): DeviceActionResult | undefined {
  if (!DEV) return undefined;
  return passwordError(password) ?? { ok: true, state: { status: "setup" } };
}

export function mockDeviceEjectSim(): DeviceActionResult | undefined {
  if (!DEV) return undefined;
  return flags.ejectFails ? { ok: false, error: "UI_SIM_INVENTORY_FULL" } : { ok: true };
}

export function toggleMockEjectFailure() {
  flags.ejectFails = !flags.ejectFails;
}
