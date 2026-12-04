import { useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setEmail, setPassword, setPasswordConfirm } from "@/store/setupSlice";
import { useLang } from "@/hooks/useLang";
import { listTheme, useSettingsTheme } from "@/components/apps/settings/theme";
import { InsetCard } from "@/components/common/InsetGroup";
import { LIST_ROOMY } from "@/components/common/listTheme";
import IconButton from "@/components/common/IconButton";
import { cleanLocal, confirmMismatch, PASSWORD_MAX } from "@/components/setup/account/accountRules";

const INPUT =
  "h-full min-w-0 flex-1 bg-transparent text-[calc(var(--u)*16)] text-[var(--in-fg)] caret-[var(--in-caret)] outline-none placeholder:text-[var(--in-ph)]";
const ROW = "flex h-[calc(var(--u)*52)] items-center gap-[calc(var(--u)*6)]";

interface PasswordRowProps {
  value: string;
  onChange: (value: string) => void;
  onEnter: () => void;
  show: boolean;
  label: string;
  autoComplete: string;
  disabled: boolean;
  invalid?: boolean;
  vars: CSSProperties;
  inputRef?: Ref<HTMLInputElement>;
  children?: ReactNode;
}

function PasswordRow({ value, onChange, onEnter, show, label, autoComplete, disabled, invalid, vars, inputRef, children }: PasswordRowProps) {
  return (
    <label className={ROW} style={vars}>
      <input
        ref={inputRef}
        value={value}
        disabled={disabled}
        type={show ? "text" : "password"}
        onChange={(e) => onChange(e.target.value.slice(0, PASSWORD_MAX))}
        onKeyDown={(e) => {
          if (e.key === "Enter") onEnter();
        }}
        placeholder={label}
        aria-label={label}
        aria-invalid={invalid || undefined}
        autoComplete={autoComplete}
        className={INPUT}
      />
      {children}
    </label>
  );
}

/** Email (local part + fixed domain) and password rows in one inset card; register mode adds a repeat row sharing the eye toggle. */
export default function AccountFields({ onSubmit, onEdit, disabled }: { onSubmit: () => void; onEdit: () => void; disabled: boolean }) {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const local = useAppSelector((s) => s.setup.email);
  const password = useAppSelector((s) => s.setup.password);
  const confirm = useAppSelector((s) => s.setup.passwordConfirm);
  const domain = useAppSelector((s) => s.phone.emailDomain);
  const register = useAppSelector((s) => s.setup.accountMode === "register");
  const [show, setShow] = useState(false);
  const confirmRef = useRef<HTMLInputElement>(null);
  const vars = { "--in-fg": t.text, "--in-ph": t.muted, "--in-caret": "#0089ff" } as CSSProperties;
  const divider = <div aria-hidden className="h-px" style={{ background: t.divider }} />;

  return (
    <InsetCard theme={listTheme(t)} metrics={LIST_ROOMY}>
      <label className={ROW} style={vars}>
        <input
          value={local}
          disabled={disabled}
          onChange={(e) => {
            onEdit();
            dispatch(setEmail(cleanLocal(e.target.value)));
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSubmit();
          }}
          placeholder={lang("UI_SETUP_EMAIL")}
          aria-label={lang("UI_SETUP_EMAIL")}
          spellCheck={false}
          autoComplete="off"
          className={INPUT}
        />
        <span className="shrink-0 text-[calc(var(--u)*16)]" style={{ color: t.muted }}>
          @{domain}
        </span>
      </label>
      {divider}
      <PasswordRow
        value={password}
        onChange={(v) => {
          onEdit();
          dispatch(setPassword(v));
        }}
        onEnter={() => (register ? confirmRef.current?.focus() : onSubmit())}
        show={show}
        label={lang("UI_SETUP_PASSWORD")}
        autoComplete={register ? "new-password" : "current-password"}
        disabled={disabled}
        vars={vars}
      >
        <IconButton tabIndex={-1} label={lang(show ? "UI_SETUP_HIDE_PASSWORD" : "UI_SETUP_SHOW_PASSWORD")} size={32} color={t.muted} side="left" onClick={() => setShow(!show)}>
          {show ? <EyeOff className="size-[calc(var(--u)*18)]" strokeWidth={2} /> : <Eye className="size-[calc(var(--u)*18)]" strokeWidth={2} />}
        </IconButton>
      </PasswordRow>
      {register && divider}
      {register && (
        <PasswordRow
          inputRef={confirmRef}
          value={confirm}
          onChange={(v) => {
            onEdit();
            dispatch(setPasswordConfirm(v));
          }}
          onEnter={onSubmit}
          show={show}
          label={lang("UI_SETUP_REPEAT_PASSWORD")}
          autoComplete="new-password"
          disabled={disabled}
          invalid={confirmMismatch(password, confirm)}
          vars={vars}
        />
      )}
    </InsetCard>
  );
}
