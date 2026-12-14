import { KeyRound } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";

/** Nudge on the owner's settings while the account has no password; never blocks anything. */
export default function PasswordBanner({ onSet }: { onSet: () => void }) {
  const lang = useLang();
  const t = useSocialTheme();
  return (
    <div
      className="flex gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*18)] p-[calc(var(--u)*14)]"
      style={{
        background: `${t.accent}1a`,
        boxShadow: `inset 0 0 0 1px ${t.accent}33`,
      }}
    >
      <span
        className="flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full"
        style={{ background: `${t.accent}29`, color: t.accent }}
      >
        <KeyRound className="size-[calc(var(--u)*18)]" strokeWidth={2.2} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-[calc(var(--u)*4)]">
        <p
          className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-bold"
          style={{ color: t.text }}
        >
          {lang("UI_KIWITTER_PASSWORD_BANNER_TITLE")}
        </p>
        <p
          className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] text-pretty"
          style={{ color: t.body }}
        >
          {lang("UI_KIWITTER_PASSWORD_BANNER_DESC")}
        </p>
        <button
          type="button"
          onClick={onSet}
          className="mt-[calc(var(--u)*6)] h-[calc(var(--u)*32)] cursor-pointer rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*14)] font-bold text-white transition duration-150 hover:opacity-90 active:scale-96"
          style={{ background: t.accent }}
        >
          {lang("UI_KIWITTER_SET_PASSWORD")}
        </button>
      </div>
    </div>
  );
}
