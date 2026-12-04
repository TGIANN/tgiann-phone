import type { CSSProperties, ReactNode } from "react";
import { ChevronRight, Info, LogIn, UserPlus } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";

/** "Add account" choices: log in to an existing account, or create a new one until the phone owns the most it may. */
export default function AddAccountOptions({
  onLogin,
  onCreate,
}: {
  onLogin: () => void;
  onCreate: () => void;
}) {
  const lang = useLang();
  const t = useSocialTheme();
  const state = useKiwitterState();
  const canCreate = state?.canCreate === true;
  const profileLimit = state?.profileLimit ?? 0;

  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)]">
      <OptionRow
        icon={<LogIn className="size-[calc(var(--u)*20)]" strokeWidth={2.3} />}
        label={lang("UI_KIWITTER_LOG_IN_EXISTING")}
        onPress={onLogin}
      />
      {canCreate && (
        <OptionRow
          icon={
            <UserPlus className="size-[calc(var(--u)*20)]" strokeWidth={2.3} />
          }
          label={lang("UI_KIWITTER_CREATE_NEW_ACCOUNT")}
          onPress={onCreate}
        />
      )}
      {!canCreate && profileLimit > 0 && (
        <p
          role="status"
          className="flex items-start gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*16)] px-[calc(var(--u)*14)] py-[calc(var(--u)*12)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]"
          style={{ background: `${t.accent}1f`, color: t.body }}
        >
          <Info
            className="mt-[calc(var(--u)*1)] size-[calc(var(--u)*16)] shrink-0"
            style={{ color: t.accent }}
            strokeWidth={2.3}
          />
          {lang("UI_KIWITTER_PROFILE_LIMIT", profileLimit)}
        </p>
      )}
    </div>
  );
}

function OptionRow({
  icon,
  label,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
}) {
  const t = useSocialTheme();
  return (
    <div
      className="rounded-[calc(var(--u)*18)]"
      style={{ background: t.input }}
    >
      <button
        type="button"
        onClick={onPress}
        className="flex h-[calc(var(--u)*60)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*18)] pr-[calc(var(--u)*12)] pl-[calc(var(--u)*8)] text-left transition duration-150 hover:bg-[var(--kiwitter-option-hover)] active:scale-98"
        style={
          {
            "--kiwitter-option-hover": t.hover,
            outlineColor: t.accent,
          } as CSSProperties
        }
      >
        <span
          className="flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center rounded-full"
          style={{ background: `${t.accent}1f`, color: t.accent }}
        >
          {icon}
        </span>
        <span
          className="min-w-0 flex-1 truncate text-[calc(var(--u)*16)] font-semibold"
          style={{ color: t.text }}
        >
          {label}
        </span>
        <ChevronRight
          className="size-[calc(var(--u)*18)] shrink-0"
          style={{ color: t.muted }}
          strokeWidth={2.3}
        />
      </button>
    </div>
  );
}
