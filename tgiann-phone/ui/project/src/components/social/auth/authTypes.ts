import type { ComponentType } from "react";
import type { SocialCodePurpose, SocialResetFinishResponse, SocialCodeSentResponse, SocialEmailOptionsResponse, SocialEmailResponse, SocialMailAccountsResponse, SocialSignupInput, SocialSignupVerifyResponse } from "@/types/social";

/** E-mail account calls of one social app; every NUI call carries the app id. */
export interface SocialAuthApi {
  /** "Log in with Mail": the phone's mail accounts and the profile each one opens. */
  mailAccounts: () => Promise<SocialMailAccountsResponse>;
  /** Signs into the address' profile, or creates one (handle + name) without a password; ok answers are the session snapshot. */
  mailContinue: (email: string, account?: { handle: string; displayName: string }) => Promise<SocialSignupVerifyResponse>;
  emailOptions: () => Promise<SocialEmailOptionsResponse>;
  signupStart: (input: SocialSignupInput) => Promise<SocialCodeSentResponse>;
  /** Right code: the new account's session snapshot. */
  signupVerify: (email: string, code: string) => Promise<SocialSignupVerifyResponse>;
  /** `target` = the e-mail (signup, email) or the typed login (reset). */
  resend: (purpose: SocialCodePurpose, target: string) => Promise<SocialCodeSentResponse>;
  /** Always ok; `maskedEmail` only when a code was really sent. */
  resetStart: (login: string) => Promise<SocialCodeSentResponse>;
  /** ok answers carry the account's handle. */
  resetFinish: (login: string, code: string, password: string) => Promise<SocialResetFinishResponse>;
  emailStart: (email: string) => Promise<SocialEmailResponse>;
  emailVerify: (email: string, code: string) => Promise<SocialEmailResponse>;
}

/** Browser-mode answers, same shape as the api but synchronous. */
export type SocialAuthMock = {
  [K in keyof SocialAuthApi]: (...args: Parameters<SocialAuthApi[K]>) => Awaited<ReturnType<SocialAuthApi[K]>>;
};

/** Who the auth screens speak for: app id (NUI `app`, sheet theme key), shown name, logo and the calls. */
export interface SocialAuthBrand {
  app: string;
  name: string;
  Mark: ComponentType<{ color: string; className?: string }>;
  api: SocialAuthApi;
}
