export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 40;
export const LOCAL_MAX = 30;

const LOCAL_RE = /^[a-z0-9._-]{3,30}$/;

export const cleanLocal = (value: string) => value.toLowerCase().replace(/\s/g, "").slice(0, LOCAL_MAX);

export const localValid = (local: string) => LOCAL_RE.test(local);

export const passwordValid = (password: string) => password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX;

/** Flags the repeat field once it can no longer turn into the password (not while it is still a matching prefix). */
export const confirmMismatch = (password: string, confirm: string) =>
  confirm.length > 0 && confirm !== password && (confirm.length >= password.length || !password.startsWith(confirm));

/** Inline line under the form: a server error wins, then the first broken rule, then the register hint. */
export function accountHint(local: string, password: string, confirm: string, register: boolean, error: string | null): { key: string; danger: boolean } | null {
  if (error) return { key: error, danger: true };
  if (local && !localValid(local)) return { key: "UI_SETUP_INVALID_EMAIL", danger: true };
  if (password && !passwordValid(password)) return { key: "UI_SETUP_INVALID_PASSWORD", danger: true };
  if (register && confirmMismatch(password, confirm)) return { key: "UI_SETUP_PASSWORD_MISMATCH", danger: true };
  if (register) return { key: "UI_SETUP_INVALID_PASSWORD", danger: false };
  return null;
}
