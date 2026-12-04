import { mock, mockAccountList, mockLogins, own, posts, profiles } from "@/dev/mockKiwitterStore";
import { mockKiwitterData } from "@/dev/mockKiwitter";

/** Browser-mode sign out / log in / switch / password / delete of Kiwitter accounts on this phone. */
const FAILS_MAX = 5;
const COOLDOWN = 60_000;
const attempts = { fails: 0, blockedUntil: 0 };

const failed = (error: string) => {
  attempts.fails += 1;
  if (attempts.fails < FAILS_MAX) return { ok: false, error };
  attempts.fails = 0;
  attempts.blockedUntil = Date.now() + COOLDOWN;
  return { ok: false, error: "UI_KIWITTER_ERR_TOO_MANY_ATTEMPTS" };
};

const signInto = (id: number) => {
  mock.ownId = id;
  mock.signedOut = false;
  mockLogins.remembered.add(id);
  return mockKiwitterData();
};

export function mockKiwitterSignOut() {
  if (!own()) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  mock.signedOut = true;
  return { ok: true };
}

export function mockKiwitterLogin(login: string, password: string) {
  if (Date.now() < attempts.blockedUntil) return { ok: false, error: "UI_KIWITTER_ERR_TOO_MANY_ATTEMPTS" };
  const clean = login.trim().replace(/^@/, "").toLowerCase();
  const emailOwner = [...mockLogins.emails].find(([, email]) => email === clean)?.[0];
  const profile = profiles.find((p) => (clean.includes("@") ? p.id === emailOwner : p.handle === clean));
  if (!profile || mockLogins.passwords.get(profile.id) !== password) return failed("UI_KIWITTER_ERR_WRONG_LOGIN");
  attempts.fails = 0;
  return signInto(profile.id);
}

export function mockKiwitterSwitchAccount(id: number) {
  if (!mockLogins.remembered.has(id)) return { ok: false, error: "UI_KIWITTER_ERR_LOGIN_EXPIRED", accounts: mockAccountList() };
  return signInto(id);
}

export function mockKiwitterForgetAccount(id: number) {
  if (mockLogins.owned.has(id) || (id === mock.ownId && !mock.signedOut)) return { ok: false, error: "UI_SOCIAL_MSG_FAILED" };
  mockLogins.remembered.delete(id);
  return { ok: true, accounts: mockAccountList() };
}

export function mockKiwitterSetPassword(password: string, current?: string) {
  const profile = own();
  if (!profile) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  if (!mockLogins.owned.has(profile.id)) return { ok: false, error: "UI_KIWITTER_ERR_OWNER_ONLY" };
  if (/\s/.test(password) || password.length < 4 || password.length > 40) return { ok: false, error: "UI_KIWITTER_ERR_PASSWORD_INVALID" };
  const existing = mockLogins.passwords.get(profile.id);
  if (existing !== undefined) {
    if (Date.now() < attempts.blockedUntil) return { ok: false, error: "UI_KIWITTER_ERR_TOO_MANY_ATTEMPTS" };
    if (existing !== current) return failed("UI_KIWITTER_ERR_WRONG_PASSWORD");
  }
  attempts.fails = 0;
  mockLogins.passwords.set(profile.id, password);
  return { ok: true, message: "UI_KIWITTER_PASSWORD_SAVED", profile: mockKiwitterData().profile ?? undefined };
}

export function mockKiwitterDeleteAccount(handle: string) {
  const profile = own();
  if (!profile) return { ok: false, error: "UI_SOCIAL_MSG_NOT_FOUND" };
  if (!mockLogins.owned.has(profile.id)) return { ok: false, error: "UI_KIWITTER_ERR_OWNER_ONLY" };
  if (handle.replace(/^@/, "").toLowerCase() !== profile.handle) return { ok: false, error: "UI_SOCIAL_MSG_HANDLE_MISMATCH" };
  for (const post of posts) if (post.authorId === profile.id) post.deleted = true;
  profiles.splice(profiles.indexOf(profile), 1);
  mock.following.clear();
  mock.blocked.clear();
  mock.ownId = null;
  mock.signedOut = false;
  mockLogins.owned.delete(profile.id);
  mockLogins.remembered.delete(profile.id);
  return { ok: true, message: "UI_SOCIAL_MSG_ACCOUNT_DELETED" };
}
