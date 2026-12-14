import { Ban } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import KiwitterMark from "@/components/apps/kiwitter/KiwitterMark";
import { useKiwitterAccount } from "@/components/apps/kiwitter/useKiwitterAccount";
import type { SocialBan } from "@/types/social";

/** Suspended account: the only screen Kiwitter shows for it until the ban ends or an admin lifts it; signing out frees the phone for other accounts. */
export default function BannedScreen({ ban }: { ban: SocialBan }) {
  const lang = useLang();
  const t = useSocialTheme();
  const account = useKiwitterAccount();
  const until =
    ban.until === null
      ? lang("UI_SOCIAL_BANNED_PERMANENT")
      : lang(
          "UI_SOCIAL_BANNED_UNTIL",
          new Date(ban.until).toLocaleString([], {
            dateStyle: "medium",
            timeStyle: "short",
          }),
        );

  return (
    <div
      className="absolute inset-0 flex flex-col items-center px-[calc(var(--u)*32)]"
      style={{ background: t.bg }}
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-[calc(var(--u)*14)] text-center">
        <span
          className="flex size-[calc(var(--u)*84)] items-center justify-center rounded-full"
          style={{ background: t.chip, color: t.danger }}
        >
          <Ban
            style={{ width: "calc(var(--u)*40)", height: "calc(var(--u)*40)" }}
            strokeWidth={2.2}
          />
        </span>
        <p
          className="mt-[calc(var(--u)*6)] text-[calc(var(--u)*21)] leading-[1.25] font-bold"
          style={{ color: t.text }}
        >
          {lang("UI_SOCIAL_BANNED_TITLE")}
        </p>
        <p
          className="text-[calc(var(--u)*15)] leading-[1.4] tabular-nums"
          style={{ color: t.body }}
        >
          {until}
        </p>
        {ban.reason && (
          <p
            className="max-w-full rounded-[calc(var(--u)*14)] px-[calc(var(--u)*14)] py-[calc(var(--u)*10)] text-[calc(var(--u)*14)] leading-[1.4] break-words"
            style={{ background: t.card, color: t.body }}
          >
            {lang("UI_SOCIAL_BANNED_REASON", ban.reason)}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => void account.signOut()}
        disabled={account.busy}
        className="mb-[calc(var(--u)*22)] h-[calc(var(--u)*44)] w-full cursor-pointer rounded-full border text-[calc(var(--u)*16)] font-bold transition duration-150 hover:opacity-80 active:scale-97 disabled:cursor-default disabled:opacity-50"
        style={{ borderColor: t.divider, color: t.text }}
      >
        {lang("UI_SOCIAL_SIGN_OUT")}
      </button>
      <div
        className="flex items-center gap-[calc(var(--u)*6)] pb-[calc(var(--u)*48)]"
        style={{ color: t.muted }}
      >
        <KiwitterMark color={t.muted} className="size-[calc(var(--u)*22)]" />
        <span className="text-[calc(var(--u)*15)] font-bold">
          {lang("UI_KIWITTER_TITLE")}
        </span>
      </div>
    </div>
  );
}
