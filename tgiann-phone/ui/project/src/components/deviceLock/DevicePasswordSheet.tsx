import { useState } from "react";
import { useStore } from "react-redux";
import { AnimatePresence, motion } from "motion/react";
import { TriangleAlert } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import type { RootState } from "@/app/store";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import { applyPhoneState } from "@/lib/phoneState";
import PasswordField from "@/components/deviceLock/PasswordField";
import DeviceButton from "@/components/deviceLock/DeviceButton";
import { deviceAuth, type DeviceAuthMode } from "@/components/deviceLock/deviceApi";
import { DEVICE_LOCK_THEME, DL } from "@/components/deviceLock/deviceLockTheme";

interface DevicePasswordSheetProps {
  mode: DeviceAuthMode | null;
  email: string;
  onClose: () => void;
}

const COPY = {
  signIn: { title: "UI_DEVICE_SIGN_IN_AGAIN", desc: "UI_DEVICE_SIGN_IN_DESC", action: "UI_DEVICE_SIGN_IN_ACTION" },
  erase: { title: "UI_DEVICE_ERASE", desc: "UI_DEVICE_ERASE_DESC", action: "UI_DEVICE_ERASE" },
} as const;

export default function DevicePasswordSheet({ mode, email, onClose }: DevicePasswordSheetProps) {
  const t = useLang();
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const [openedMode, setOpenedMode] = useState<DeviceAuthMode | null>(mode);
  const [shownMode, setShownMode] = useState<DeviceAuthMode>(mode ?? "signIn");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useSheetFocus<HTMLInputElement>(mode !== null);

  if (mode !== openedMode) {
    setOpenedMode(mode);
    if (mode !== null) {
      setShownMode(mode);
      setPassword("");
      setError(null);
      setBusy(false);
    }
  }

  const copy = COPY[shownMode];
  const erase = shownMode === "erase";

  const onChange = (value: string) => {
    setPassword(value);
    setError(null);
  };

  const submit = async () => {
    if (busy || !password || mode === null) return;
    setBusy(true);
    setError(null);
    const res = await deviceAuth(mode, password);
    if (res.ok && res.state) {
      applyPhoneState(dispatch, store.getState(), res.state);
      return;
    }
    setBusy(false);
    setError(res.error ?? "UI_DEVICE_ACTION_FAILED");
    window.requestAnimationFrame(() => inputRef.current?.select());
  };

  return (
    <Sheet open={mode !== null} onClose={busy ? () => {} : onClose} title={t(copy.title)} theme={DEVICE_LOCK_THEME} draggable={!busy}>
      <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*20)] pb-[calc(var(--u)*36)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H + 4})` }}>
        {erase && (
          <div className="flex items-start gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*14)] p-[calc(var(--u)*14)]" style={{ background: DL.dangerTint }}>
            <TriangleAlert className="mt-[calc(var(--u)*1)] w-[calc(var(--u)*20)] shrink-0" style={{ color: DL.danger }} strokeWidth={2.2} />
            <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium" style={{ color: DL.text }}>
              {t("UI_DEVICE_ERASE_WARNING")}
            </p>
          </div>
        )}
        <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] break-words" style={{ color: DL.muted }}>
          {t(copy.desc, email)}
        </p>
        <div className="flex flex-col gap-[calc(var(--u)*8)]">
          <PasswordField value={password} onChange={onChange} onSubmit={submit} invalid={error !== null} disabled={busy} inputRef={inputRef} />
          <div className="min-h-[calc(var(--u)*18)] px-[calc(var(--u)*4)]" role="alert" aria-live="polite">
            <AnimatePresence initial={false} mode="wait">
              {error && (
                <motion.p key={error} {...anim.crossfade} className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: DL.danger }}>
                  {t(error)}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
        <DeviceButton tone={erase ? "danger" : "accent"} busy={busy} disabled={!password} onClick={submit}>
          {t(copy.action)}
        </DeviceButton>
      </div>
    </Sheet>
  );
}
