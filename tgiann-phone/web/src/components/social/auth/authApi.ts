import { fetchNui } from "@/lib/nui";
import type { SocialAuthApi, SocialAuthMock } from "@/components/social/auth/authTypes";

const DEV = __PHONE_MOCK__;

/** NUI names match the social auth proxies in client Lua; `mock` answers in browser mode only. */
export function createSocialAuthApi(app: string, mock?: SocialAuthMock): SocialAuthApi {
  const opts = <T,>(answer: () => T, mockDelay = 450) => ({ mockData: DEV && mock ? answer() : undefined, mockDelay });
  return {
    mailAccounts: () => fetchNui("socialMailAccounts", { app }, opts(() => mock!.mailAccounts(), 250)),
    mailContinue: (email, account) => fetchNui("socialMailContinue", { app, email, ...account }, opts(() => mock!.mailContinue(email, account))),
    emailOptions: () => fetchNui("socialEmailOptions", { app }, opts(() => mock!.emailOptions(), 150)),
    signupStart: (input) => fetchNui("socialSignupStart", { app, ...input }, opts(() => mock!.signupStart(input))),
    signupVerify: (email, code) => fetchNui("socialSignupVerify", { app, email, code }, opts(() => mock!.signupVerify(email, code))),
    resend: (purpose, target) => fetchNui("socialCodeResend", purpose === "reset" ? { app, purpose, login: target } : { app, purpose, email: target }, opts(() => mock!.resend(purpose, target))),
    resetStart: (login) => fetchNui("socialResetStart", { app, login }, opts(() => mock!.resetStart(login))),
    resetFinish: (login, code, password) => fetchNui("socialResetFinish", { app, login, code, password }, opts(() => mock!.resetFinish(login, code, password))),
    emailStart: (email) => fetchNui("socialEmailStart", { app, email }, opts(() => mock!.emailStart(email))),
    emailVerify: (email, code) => fetchNui("socialEmailVerify", { app, email, code }, opts(() => mock!.emailVerify(email, code))),
  };
}
