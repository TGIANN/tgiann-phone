import type { PhoneSettingsPayload, PhoneStatePayload, SimActionResult } from "@/types/phone";
import type { SetupAccountResult } from "@/components/setup/account/useAccountSubmit";

const DEV = __PHONE_MOCK__;

/** Browser scenario for the setup wizard, switched from the DevPanel. */
export const setupScenario = { simEnabled: true, hasSim: false, failNextComplete: false };

const SIM_NUMBER = "5551230142";
let current: PhoneStatePayload = { status: "ready" };

function readyState(email: string, settings: PhoneSettingsPayload, setupDone: boolean): PhoneStatePayload {
  const sim = setupScenario.simEnabled && setupScenario.hasSim ? { number: SIM_NUMBER, disabled: false } : null;
  const phoneNumber = !setupScenario.simEnabled || sim ? SIM_NUMBER : undefined;
  current = { status: "ready", email, phoneNumber, sim, tgiFaceMatch: false, settings, notifications: [], contacts: [], setupDone };
  return current;
}

/** Local parts steer the result: "taken" / "busy" / "fail" on register, "nobody" or password "wrong123" on sign in, "new..." signs in to an unfinished account. */
export function mockSetupAccount(req: { mode: "register" | "login"; email: string; password: string }): SetupAccountResult | undefined {
  if (!DEV) return undefined;
  const local = req.email.split("@")[0];
  if (req.mode === "register") {
    if (local === "taken") return { ok: false, error: "UI_SETUP_EMAIL_TAKEN" };
    if (local === "busy") return { ok: false, error: "UI_SETUP_BUSY" };
    if (local === "fail") return { ok: false };
    return { ok: true, state: readyState(req.email, { pin: null, theme: "dark" }, false) };
  }
  if (local === "nobody" || req.password === "wrong123") return { ok: false, error: "UI_SETUP_WRONG_CREDENTIALS" };
  if (local.startsWith("new")) return { ok: true, state: readyState(req.email, { pin: null, theme: "dark" }, false) };
  return { ok: true, state: readyState(req.email, { pin: "1234", theme: "dark", motionLevel: "full" }, true) };
}

export function mockSimInsert(slot: number): SimActionResult | undefined {
  if (!DEV) return undefined;
  if (slot === 5) return { ok: true, number: "3105550199", sim: { number: "3105550199", disabled: true } };
  const number = slot === 7 ? "3125550123" : "2129984471";
  current = { ...current, phoneNumber: number, sim: { number, disabled: false } };
  return { ok: true, number, sim: { number, disabled: false } };
}

export function mockSetupComplete(req: { pin: string | null; theme: "dark" | "light"; lockScreens: unknown; lockScreenId: string; hideNotifContentOnLock: boolean; motionLevel: "full" | "reduced" | "off" }): { ok: boolean; state?: PhoneStatePayload } | undefined {
  if (!DEV) return undefined;
  if (setupScenario.failNextComplete) {
    setupScenario.failNextComplete = false;
    return { ok: false };
  }
  return { ok: true, state: { ...current, settings: { ...current.settings, ...req }, setupDone: true } };
}

/** Ready payload of an account that left the wizard after the account step. */
export function mockResumeState(): PhoneStatePayload {
  return readyState("dario.venn@tgi.mail", { pin: null, theme: "dark" }, false);
}
