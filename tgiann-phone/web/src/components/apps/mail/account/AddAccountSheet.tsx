import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useIsAppPreview } from "@/lib/appPreview";
import Sheet from "@/components/Sheet";
import Segmented from "@/components/common/Segmented";
import { setMailAccountSheet, setMailStack } from "@/store/mailSlice";
import { mailApi } from "@/components/apps/mail/mailApi";
import { applyAccountResult } from "@/components/apps/mail/mailActions";
import { LOCAL_PART_RE } from "@/components/apps/mail/mailFormat";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import { AddressField, PasswordField } from "@/components/apps/mail/account/AccountFields";
import { PillButton } from "@/components/apps/mail/parts";

type Mode = "signup" | "login";

const PASSWORD_MIN = 6;
const PASSWORD_MAX = 40;

/** Extra account: Sign Up creates `<name>@<domain>`, Log In adds an existing one; the new address becomes active. */
export default function AddAccountSheet() {
  const open = useAppSelector((s) => s.mail.accountSheet);
  const preview = useIsAppPreview();
  const dispatch = useAppDispatch();
  const lang = useLang();
  return (
    <Sheet open={open && !preview} onClose={() => dispatch(setMailAccountSheet(false))} title={lang("UI_MAIL_ADD_ACCOUNT")} theme="mail">
      <AddAccountForm />
    </Sheet>
  );
}

function AddAccountForm() {
  const t = useMailTheme();
  const lang = useLang();
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const domain = useAppSelector((s) => s.mail.boot?.domain ?? s.phone.emailDomain ?? "");
  const [mode, setMode] = useState<Mode>("signup");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false);
  const confirmRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameOk = LOCAL_PART_RE.test(name);
  const passOk = mode === "login" ? password.length > 0 : password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX;
  const nameHint = name.length > 0 && !nameOk;
  const passHint = mode === "signup" && password.length > 0 && !passOk;
  const confirmHint = mode === "signup" && confirm.length > 0 && confirm !== password && (confirm.length >= password.length || !password.startsWith(confirm));
  const canSubmit = nameOk && passOk && (mode === "login" || confirm === password) && !busy;

  const submit = () => {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    const call = mode === "signup" ? mailApi.create(name, password) : mailApi.login(`${name}@${domain}`, password);
    call
      .then((res) => {
        const out = applyAccountResult(dispatch, res, true);
        if (!out.ok) return setError(out.error ?? "UI_MAIL_ERR_FAILED");
        dispatch(setMailAccountSheet(false));
        dispatch(setMailStack([{ name: "list", folder: "inbox" }]));
      })
      .catch(() => setError("UI_MAIL_ERR_FAILED"))
      .finally(() => setBusy(false));
  };

  const hint = error ? { key: error, text: lang(error), danger: true } : nameHint ? { key: "name", text: lang("UI_MAIL_ERR_INVALID_ADDRESS"), danger: true } : passHint ? { key: "pass", text: lang("UI_MAIL_ERR_INVALID_PASSWORD"), danger: true } : confirmHint ? { key: "confirm", text: lang("UI_MAIL_PASSWORD_MISMATCH"), danger: true } : { key: mode, text: lang(mode === "signup" ? "UI_MAIL_SIGNUP_HINT" : "UI_MAIL_LOGIN_HINT"), danger: false };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*14)] px-[calc(var(--u)*20)] pt-[calc(var(--u)*64)] pb-[calc(var(--u)*34)]">
      <Segmented<Mode>
        value={mode}
        onChange={(m) => {
          setMode(m);
          setConfirm("");
          setError(null);
        }}
        options={[
          { value: "signup", label: lang("UI_MAIL_SIGN_UP") },
          { value: "login", label: lang("UI_MAIL_LOG_IN") },
        ]}
        theme={{ track: t.field, thumb: t.dark ? "#3a3f48" : "#ffffff", text: t.muted, activeText: t.text }}
      />
      <AddressField value={name} onChange={(v) => { setName(v); setError(null); }} domain={domain} invalid={nameHint} autoFocus onSubmit={submit} />
      <PasswordField
        value={password}
        onChange={(v) => { setPassword(v); setError(null); }}
        invalid={passHint}
        onSubmit={mode === "signup" ? () => confirmRef.current?.focus() : submit}
        visible={visible}
        onToggleVisible={() => setVisible((v) => !v)}
      />
      {mode === "signup" && (
        <PasswordField inputRef={confirmRef} value={confirm} onChange={(v) => { setConfirm(v); setError(null); }} invalid={confirmHint} onSubmit={submit} visible={visible} labelKey="UI_MAIL_REPEAT_PASSWORD" />
      )}
      <div className="min-h-[calc(var(--u)*36)] px-[calc(var(--u)*4)]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={hint.key} {...anim.mailHint} role={hint.danger ? "alert" : undefined} className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: hint.danger ? t.danger : t.muted }}>
            {hint.text}
          </motion.p>
        </AnimatePresence>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={mode} {...anim.mailFormSwap}>
          <PillButton label={lang(mode === "signup" ? "UI_MAIL_CREATE_ACCOUNT" : "UI_MAIL_LOG_IN")} onPress={submit} disabled={!canSubmit} busy={busy} className="h-[calc(var(--u)*50)] w-full text-[calc(var(--u)*17)]" />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
