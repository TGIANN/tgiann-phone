import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { useSocialTheme } from "@/components/social/socialTheme";
import PasswordField from "@/components/social/auth/PasswordField";
import { useKiwitterAccount } from "@/components/apps/kiwitter/useKiwitterAccount";

const PASSWORD_MIN = 4;

interface PasswordSheetProps {
  open: boolean;
  /** A password exists: the current one is asked first. */
  hasPassword: boolean;
  onClose: () => void;
}

/** Set or change the login password; saving signs every other phone out of the account. */
export default function PasswordSheet({
  open,
  hasPassword,
  onClose,
}: PasswordSheetProps) {
  const lang = useLang();
  // A fresh form on every open; the closing sheet keeps its fields and mode while it slides out
  const [session, setSession] = useState({ open, version: 0, hasPassword });
  if (open !== session.open)
    setSession(
      open
        ? { open, version: session.version + 1, hasPassword }
        : { ...session, open },
    );
  return (
    <Sheet
      open={open}
      onClose={onClose}
      theme="kiwitter"
      title={lang(
        session.hasPassword
          ? "UI_KIWITTER_CHANGE_PASSWORD"
          : "UI_KIWITTER_SET_PASSWORD",
      )}
    >
      <PasswordForm
        key={session.version}
        active={open}
        hasPassword={session.hasPassword}
        onDone={onClose}
      />
    </Sheet>
  );
}

function PasswordForm({
  active,
  hasPassword,
  onDone,
}: {
  active: boolean;
  hasPassword: boolean;
  onDone: () => void;
}) {
  const lang = useLang();
  const t = useSocialTheme();
  const anim = useAnim();
  const { busy, setPassword } = useKiwitterAccount();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [error, setError] = useState<string | null>(null);
  const firstRef = useSheetFocus<HTMLInputElement>(active);

  const mismatch = repeat.length > 0 && repeat !== next;
  const shown = error ?? (mismatch ? "UI_KIWITTER_PASSWORD_MISMATCH" : null);
  const canSave =
    !busy &&
    (!hasPassword || current.length > 0) &&
    next.length >= PASSWORD_MIN &&
    repeat === next;

  const edit = (set: (value: string) => void) => (value: string) => {
    set(value);
    if (error) setError(null);
  };

  const save = () => {
    if (!canSave) return;
    void setPassword(next, hasPassword ? current : undefined).then((err) =>
      err ? setError(err) : onDone(),
    );
  };

  return (
    <div
      className="flex flex-col gap-[calc(var(--u)*14)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*34)]"
      style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H + 4})` }}
    >
      {hasPassword && (
        <PasswordField
          variant="filled"
          label={lang("UI_KIWITTER_CURRENT_PASSWORD")}
          value={current}
          onChange={edit(setCurrent)}
          inputRef={firstRef}
          invalid={error === "UI_KIWITTER_ERR_WRONG_PASSWORD"}
          onEnter={save}
        />
      )}
      <PasswordField
        variant="filled"
        label={lang("UI_KIWITTER_NEW_PASSWORD")}
        value={next}
        onChange={edit(setNext)}
        inputRef={hasPassword ? undefined : firstRef}
        autoComplete="new-password"
        onEnter={save}
      />
      <PasswordField
        variant="filled"
        label={lang("UI_KIWITTER_CONFIRM_PASSWORD")}
        value={repeat}
        onChange={edit(setRepeat)}
        autoComplete="new-password"
        invalid={mismatch}
        onEnter={save}
      />
      <div className="flex min-h-[calc(var(--u)*36)] flex-col justify-center">
        <AnimatePresence initial={false} mode="wait">
          {shown ? (
            <motion.p
              key={shown}
              {...anim.setupHint}
              role="alert"
              className="flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium"
              style={{ color: t.danger }}
            >
              <CircleAlert
                className="size-[calc(var(--u)*15)] shrink-0"
                strokeWidth={2.2}
              />
              {lang(shown)}
            </motion.p>
          ) : (
            <motion.p
              key="hint"
              {...anim.setupHint}
              className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] text-pretty"
              style={{ color: t.muted }}
            >
              {lang("UI_KIWITTER_PASSWORD_HINT")}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <button
        type="button"
        onClick={save}
        disabled={!canSave}
        aria-busy={busy}
        className="h-[calc(var(--u)*46)] w-full cursor-pointer rounded-full text-[calc(var(--u)*16)] font-bold transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default disabled:opacity-40"
        style={{ background: t.pill, color: t.pillText }}
      >
        {lang("UI_SOCIAL_SAVE")}
      </button>
    </div>
  );
}
