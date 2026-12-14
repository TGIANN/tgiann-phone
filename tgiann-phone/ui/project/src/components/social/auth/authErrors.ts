export type CodeErrorKind = "wrong" | "dead" | "wait" | "other";

/** Server error keys end in the reason (UI_<APP>_ERR_CODE_WRONG...), whatever the app prefix. */
export function codeErrorKind(error: string): CodeErrorKind {
  if (error.endsWith("_CODE_WRONG")) return "wrong";
  if (error.endsWith("_CODE_EXPIRED") || error.endsWith("_CODE_TOO_MANY")) return "dead";
  if (error.endsWith("_RESEND_WAIT")) return "wait";
  return "other";
}

export const CODE_LENGTH = 6;
export const RESEND_SECONDS = 60;
export const EMAIL_MAX = 80;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (value: string) => value.length <= EMAIL_MAX && EMAIL_RE.test(value);

/** "0:42" for the resend countdown. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
