import { useCallback, useEffect, useState } from "react";
import { useLang } from "@/hooks/useLang";
import { codeErrorKind, RESEND_SECONDS } from "@/components/social/auth/authErrors";

interface CodeAnswer {
  ok: boolean;
  error?: string;
  triesLeft?: number;
  resendIn?: number;
}

/** Seconds left on a restartable countdown, ticking once a second. */
function useCountdown(initialDeadline: number) {
  const [clock, setClock] = useState(() => ({ now: Date.now(), deadline: initialDeadline }));
  const running = clock.deadline > clock.now;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setClock((c) => ({ ...c, now: Date.now() })), 1000);
    return () => window.clearInterval(id);
  }, [running, clock.deadline]);
  const restart = useCallback((seconds: number) => {
    const now = Date.now();
    const deadline = now + seconds * 1000;
    setClock({ now, deadline });
    return deadline;
  }, []);
  return [Math.max(0, Math.ceil((clock.deadline - clock.now) / 1000)), restart] as const;
}

/** State of one mailed code: typed digits, the error / info line, the dead state and the resend countdown.
 *  `resendAt` (epoch ms) comes from the flow store; `onResent` stores the next one. */
export function useCodeFlow(resend: () => Promise<CodeAnswer | undefined>, resendAt: number, onResent?: (resendAt: number) => void, initialCode = "") {
  const lang = useLang();
  const [code, setCodeRaw] = useState(initialCode);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [dead, setDead] = useState(false);
  const [shake, setShake] = useState(0);
  const [resending, setResending] = useState(false);
  const [resendLeft, restart] = useCountdown(resendAt);

  const setCode = useCallback((value: string) => {
    setCodeRaw(value);
    setError(null);
    setInfo(null);
  }, []);

  /** Applies a failed check; returns true when the answer was ok. */
  const handle = useCallback(
    (res: CodeAnswer | undefined) => {
      if (res?.ok) return true;
      const key = res?.error ?? "UI_SOCIAL_MSG_FAILED";
      const kind = codeErrorKind(key);
      setInfo(null);
      if (kind === "wrong" && res?.triesLeft !== 0) {
        setShake((n) => n + 1);
        setCodeRaw("");
        setError(typeof res?.triesLeft === "number" ? lang("UI_SOCIAL_AUTH_CODE_WRONG_LEFT", res.triesLeft) : lang(key));
      } else if (kind === "wrong" || kind === "dead") {
        setShake((n) => n + 1);
        setCodeRaw("");
        setDead(true);
        setError(lang("UI_SOCIAL_AUTH_CODE_DEAD"));
      } else {
        setError(lang(key, res?.resendIn ?? ""));
      }
      return false;
    },
    [lang]
  );

  const sendAgain = useCallback(async () => {
    if (resending || resendLeft > 0) return;
    setResending(true);
    const res = await resend().catch(() => undefined);
    setResending(false);
    if (typeof res?.resendIn === "number") onResent?.(restart(res.resendIn));
    if (!res?.ok) {
      setError(lang(res?.error ?? "UI_SOCIAL_MSG_FAILED", res?.resendIn ?? ""));
      return;
    }
    if (typeof res.resendIn !== "number") onResent?.(restart(RESEND_SECONDS));
    setCodeRaw("");
    setDead(false);
    setError(null);
    setInfo(lang("UI_SOCIAL_AUTH_CODE_SENT"));
  }, [resend, resending, resendLeft, restart, onResent, lang]);

  return { code, setCode, error, info, dead, shake, handle, resendLeft, resending, sendAgain };
}

export type CodeFlow = ReturnType<typeof useCodeFlow>;
