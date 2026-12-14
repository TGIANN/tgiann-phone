import type { SocialAuthMock } from "@/components/social/auth/authTypes";
import type { SocialCodePurpose, SocialProfile, SocialSignupInput } from "@/types/social";
import { MOCK_MAIL } from "@/dev/mockMail";
import { maskEmail, mock, mockCanCreate, mockLogins, own, profiles } from "@/dev/mockKiwitterStore";
import { mockKiwitterData } from "@/dev/mockKiwitter";
import { kiwitterMails } from "@/dev/mockKiwitterAuthMail";

/** Browser-mode e-mail sign-up, reset and e-mail change of Kiwitter: 6-digit codes, 10 min, 5 tries, 60 s between sends. */
const TTL = 10 * 60_000;
const COOLDOWN = 60_000;
const TRIES = 5;

interface PendingCode {
  code: string;
  tries: number;
  expires: number;
  sentAt: number;
  signup?: SocialSignupInput;
  profileId?: number;
}

const codes = new Map<string, PendingCode>();
/** Last reset mail (dev button "reset mail button") and last code mailed anywhere (dev button "last mailed code"). */
export const mockKiwitterLastReset = { login: "", code: "" };
export const mockKiwitterLastCode = { address: "", code: "" };

const keyOf = (purpose: SocialCodePurpose, address: string) => `${purpose}:${address}`;
const fresh = () => String(Math.floor(100000 + Math.random() * 900000));
const waitLeft = (pending?: PendingCode) => (pending ? Math.max(0, Math.ceil((pending.sentAt + COOLDOWN - Date.now()) / 1000)) : 0);
const emailOwner = (email: string) => [...mockLogins.emails].find(([, e]) => e === email)?.[0];
const byLogin = (login: string) => {
  const clean = login.trim().replace(/^@/, "").toLowerCase();
  return clean.includes("@") ? profiles.find((p) => p.id === emailOwner(clean)) : profiles.find((p) => p.handle === clean);
};

function issue(purpose: SocialCodePurpose, address: string, extra: Partial<PendingCode> = {}) {
  const code = fresh();
  codes.set(keyOf(purpose, address), { code, tries: 0, expires: Date.now() + TTL, sentAt: Date.now(), ...extra });
  Object.assign(mockKiwitterLastCode, { address, code });
  return code;
}

/** Wrong answers use a try; the fifth wrong one kills the code. */
function check(purpose: SocialCodePurpose, address: string, code: string) {
  const pending = codes.get(keyOf(purpose, address));
  if (!pending || Date.now() > pending.expires) return { error: "UI_SOCIAL_MSG_CODE_EXPIRED" };
  if (pending.tries >= TRIES) return { error: "UI_SOCIAL_MSG_CODE_TOO_MANY" };
  if (pending.code !== code) {
    pending.tries += 1;
    return { error: "UI_SOCIAL_MSG_CODE_WRONG", triesLeft: TRIES - pending.tries };
  }
  codes.delete(keyOf(purpose, address));
  return { pending };
}

function emailProblem(email: string, selfId?: number) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "UI_SOCIAL_MSG_EMAIL_INVALID";
  if (!MOCK_MAIL?.exists(email)) return "UI_SOCIAL_MSG_EMAIL_NOT_FOUND";
  const owner = emailOwner(email);
  if (owner !== undefined && owner !== selfId) return "UI_SOCIAL_MSG_EMAIL_TAKEN";
  return null;
}

function createProfile(input: SocialSignupInput) {
  const profile: SocialProfile = { id: Math.max(0, ...profiles.map((p) => p.id)) + 1, handle: input.handle, displayName: input.displayName, avatarUrl: input.avatarUrl ?? null, verified: false, premium: false, bio: null, bannerUrl: null, location: null, createdAt: Date.now(), postsCount: 0, followersCount: 0, followingCount: 0 };
  profiles.push(profile);
  mock.ownId = profile.id;
  mock.signedOut = false;
  mockLogins.owned.add(profile.id);
  mockLogins.remembered.add(profile.id);
  mockLogins.passwords.set(profile.id, input.password);
  mockLogins.emails.set(profile.id, input.email);
  kiwitterMails.welcome(input.email, input.handle);
  const data = mockKiwitterData();
  return { ...data, profile: data.profile ?? undefined };
}

function resetSend(login: string) {
  const profile = byLogin(login);
  const email = profile ? mockLogins.emails.get(profile.id) : undefined;
  if (!profile || !email) return { ok: true };
  const pending = codes.get(keyOf("reset", email));
  if (waitLeft(pending) > 0) return { ok: true, maskedEmail: maskEmail(email), resendIn: waitLeft(pending) };
  const code = issue("reset", email, { profileId: profile.id });
  Object.assign(mockKiwitterLastReset, { login: profile.handle, code });
  kiwitterMails.reset(email, profile.handle, code);
  return { ok: true, maskedEmail: maskEmail(email), resendIn: COOLDOWN / 1000 };
}

function resendTo(purpose: SocialCodePurpose, address: string) {
  const pending = codes.get(keyOf(purpose, address));
  if (!pending) return { ok: false, error: "UI_SOCIAL_MSG_CODE_EXPIRED" };
  const wait = waitLeft(pending);
  if (wait > 0) return { ok: false, error: "UI_SOCIAL_MSG_RESEND_WAIT", resendIn: wait };
  const code = issue(purpose, address, { signup: pending.signup, profileId: pending.profileId });
  kiwitterMails.code(address, code, purpose === "signup" ? "signup" : "email");
  return { ok: true, resendIn: COOLDOWN / 1000 };
}

export const MOCK_KIWITTER_AUTH: SocialAuthMock | undefined = __PHONE_MOCK__
  ? {
      mailAccounts: () => ({
        ok: true,
        suggestedName: "Alex Rivera",
        accounts: (MOCK_MAIL?.signedIn() ?? []).map((address) => {
          const profile = profiles.find((p) => p.id === emailOwner(address));
          return { address, profile: profile && { handle: profile.handle, displayName: profile.displayName, avatarUrl: profile.avatarUrl } };
        }),
      }),
      mailContinue: (email, account) => {
        if (!MOCK_MAIL?.signedIn().includes(email)) return { ok: false, error: "UI_SOCIAL_MSG_MAIL_NOT_YOURS" };
        const id = emailOwner(email);
        if (id !== undefined) {
          mock.ownId = id;
          mock.signedOut = false;
          mockLogins.remembered.add(id);
          const data = mockKiwitterData();
          return { ...data, profile: data.profile ?? undefined };
        }
        if (!account) return { ok: false, error: "UI_SOCIAL_MSG_FAILED" };
        if (!mockCanCreate()) return { ok: false, error: "UI_KIWITTER_ERR_PROFILE_LIMIT" };
        if (profiles.some((p) => p.handle === account.handle)) return { ok: false, error: "UI_SOCIAL_MSG_HANDLE_TAKEN" };
        const res = createProfile({ email, handle: account.handle, displayName: account.displayName, password: "" });
        if (mock.ownId !== null) mockLogins.passwords.delete(mock.ownId);
        return res;
      },
      emailOptions: () => ({ ok: true, addresses: MOCK_MAIL?.signedIn() ?? [] }),
      signupStart: (input) => {
        if (!mockCanCreate()) return { ok: false, error: "UI_KIWITTER_ERR_PROFILE_LIMIT" };
        if (/\s/.test(input.password) || input.password.length < 4 || input.password.length > 40) return { ok: false, error: "UI_KIWITTER_ERR_PASSWORD_INVALID" };
        if (profiles.some((p) => p.handle === input.handle)) return { ok: false, error: "UI_SOCIAL_MSG_HANDLE_TAKEN" };
        const problem = emailProblem(input.email);
        if (problem) return { ok: false, error: problem };
        const wait = waitLeft(codes.get(keyOf("signup", input.email)));
        if (wait > 0) return { ok: false, error: "UI_SOCIAL_MSG_RESEND_WAIT", resendIn: wait };
        kiwitterMails.code(input.email, issue("signup", input.email, { signup: input }), "signup");
        return { ok: true, maskedEmail: input.email, resendIn: COOLDOWN / 1000 };
      },
      signupVerify: (email, code) => {
        const res = check("signup", email, code);
        if (!res.pending?.signup) return { ok: false, error: res.error, triesLeft: res.triesLeft };
        return createProfile(res.pending.signup);
      },
      resend: (purpose, target) => {
        if (purpose !== "reset") return resendTo(purpose, target);
        const res = resetSend(target);
        return res.resendIn === COOLDOWN / 1000 || !res.maskedEmail ? res : { ok: false, error: "UI_SOCIAL_MSG_RESEND_WAIT", resendIn: res.resendIn };
      },
      resetStart: resetSend,
      resetFinish: (login, code, password) => {
        const profile = byLogin(login);
        const email = profile ? mockLogins.emails.get(profile.id) : undefined;
        if (!profile || !email) return { ok: false, error: "UI_SOCIAL_MSG_CODE_EXPIRED" };
        const res = check("reset", email, code);
        if (!res.pending) return { ok: false, error: res.error, triesLeft: res.triesLeft };
        if (/\s/.test(password) || password.length < 4 || password.length > 40) return { ok: false, error: "UI_KIWITTER_ERR_PASSWORD_INVALID" };
        mockLogins.passwords.set(profile.id, password);
        kiwitterMails.passwordChanged(email, profile.handle);
        return { ok: true, login: profile.handle };
      },
      emailStart: (email) => {
        const profile = own();
        if (!profile || mock.signedOut || !mockLogins.owned.has(profile.id)) return { ok: false, error: "UI_KIWITTER_ERR_OWNER_ONLY" };
        const problem = emailProblem(email, profile.id);
        if (problem) return { ok: false, error: problem };
        const wait = waitLeft(codes.get(keyOf("email", email)));
        if (wait > 0) return { ok: false, error: "UI_SOCIAL_MSG_RESEND_WAIT", resendIn: wait };
        kiwitterMails.code(email, issue("email", email, { profileId: profile.id }), "email");
        return { ok: true, email, maskedEmail: email, resendIn: COOLDOWN / 1000 };
      },
      emailVerify: (email, code) => {
        const res = check("email", email, code);
        if (!res.pending?.profileId) return { ok: false, error: res.error, triesLeft: res.triesLeft };
        const id = res.pending.profileId;
        const old = mockLogins.emails.get(id);
        const handle = profiles.find((p) => p.id === id)?.handle ?? "";
        mockLogins.emails.set(id, email);
        if (old) kiwitterMails.emailChanged(old, handle, email);
        return { ok: true, email, message: "UI_SOCIAL_AUTH_EMAIL_SAVED" };
      },
    }
  : undefined;
