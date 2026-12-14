import { useLang } from "@/hooks/useLang";
import SocialTopBar, {
  SOCIAL_TOPBAR_H,
} from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import KiwitterMark from "@/components/apps/kiwitter/KiwitterMark";
import LoginFields from "@/components/apps/kiwitter/signin/LoginFields";

/** Log in to any Kiwitter account with its username or e-mail and password; "Forgot password?" starts the mailed reset. */
export default function LoginScreen({
  onBack,
  initialLogin,
  onForgot,
}: {
  onBack: () => void;
  initialLogin?: string;
  onForgot: (login: string) => void;
}) {
  const lang = useLang();
  const t = useSocialTheme();
  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{ background: t.bg }}
    >
      <div
        className="ph-scroll min-h-0 flex-1 overflow-y-auto px-[calc(var(--u)*24)] pb-[calc(var(--u)*40)]"
        style={{ paddingTop: `calc(var(--u) * ${SOCIAL_TOPBAR_H + 12})` }}
      >
        <KiwitterMark color={t.accent} className="size-[calc(var(--u)*40)]" />
        <h1
          className="mt-[calc(var(--u)*18)] text-[calc(var(--u)*26)] leading-[calc(var(--u)*32)] font-bold tracking-[-0.01em] text-balance"
          style={{ color: t.text }}
        >
          {lang("UI_KIWITTER_LOGIN_TITLE")}
        </h1>
        <p
          className="mt-[calc(var(--u)*8)] mb-[calc(var(--u)*28)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)] text-pretty"
          style={{ color: t.muted }}
        >
          {lang("UI_KIWITTER_LOGIN_DESC")}
        </p>
        <LoginFields active initialLogin={initialLogin} onForgot={onForgot} />
      </div>
      <SocialTopBar
        title=""
        onBack={onBack}
        backLabel={lang("UI_SOCIAL_BACK")}
      />
    </div>
  );
}
