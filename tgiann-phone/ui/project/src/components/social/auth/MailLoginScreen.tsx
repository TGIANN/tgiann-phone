import { useEffect, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, Mail } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import Avatar from "@/components/Avatar";
import VirtualList from "@/components/VirtualList";
import { useSocialTheme } from "@/components/social/socialTheme";
import AuthPage from "@/components/social/auth/AuthPage";
import AuthButton from "@/components/social/auth/AuthButton";
import MailConsent from "@/components/social/auth/MailConsent";
import type { SocialAuthBrand } from "@/components/social/auth/authTypes";
import type {
  SocialMailAccount,
  SocialSignupVerifyResponse,
} from "@/types/social";

const ROW_H = 68;
const GAP = 8;
const MAX_ROWS = 4;

interface MailLoginScreenProps {
  brand: SocialAuthBrand;
  onBack: () => void;
  /** "Log in another way": back to the classic options. */
  onOther: () => void;
  onDone: (res: SocialSignupVerifyResponse) => void;
  handleMin?: number;
  handleMax?: number;
}

/** "Log in with Mail" (like "Sign in with Google"): pick one of the phone's mail accounts, then the consent step slides over. */
export default function MailLoginScreen({
  brand,
  onBack,
  onOther,
  onDone,
  handleMin,
  handleMax,
}: MailLoginScreenProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const anim = useAnim();
  const [data, setData] = useState<{
    accounts: SocialMailAccount[];
    suggestedName?: string;
  } | null>(null);
  const [picked, setPicked] = useState<SocialMailAccount | null>(null);

  useEffect(() => {
    let alive = true;
    void brand.api
      .mailAccounts()
      .catch(() => undefined)
      .then(
        (res) =>
          alive &&
          setData({
            accounts: res?.accounts ?? [],
            suggestedName: res?.suggestedName,
          }),
      );
    return () => {
      alive = false;
    };
  }, [brand.api]);

  const rows = data
    ? Math.min(
        data.accounts.length,
        MAX_ROWS + (data.accounts.length > MAX_ROWS ? 0.5 : 0),
      )
    : 0;
  const height = rows * ROW_H + Math.max(0, Math.ceil(rows) - 1) * GAP;

  return (
    <div className="absolute inset-0 overflow-hidden">
      <AuthPage
        brand={brand}
        title={lang("UI_SOCIAL_AUTH_MAIL_TITLE")}
        description={lang(
          data && data.accounts.length === 0
            ? "UI_SOCIAL_AUTH_MAIL_NONE"
            : "UI_SOCIAL_AUTH_MAIL_DESC",
          brand.name,
        )}
        onBack={onBack}
        footer={
          <AuthButton variant="secondary" onClick={onOther}>
            {lang("UI_SOCIAL_AUTH_MAIL_OTHER")}
          </AuthButton>
        }
      >
        {!data ? (
          <div className="flex h-[calc(var(--u)*120)] items-center justify-center">
            <span
              className="size-[calc(var(--u)*22)] animate-spin rounded-full border-[calc(var(--u)*2.5)]"
              style={{ borderColor: t.divider, borderTopColor: t.accent }}
            />
          </div>
        ) : (
          data.accounts.length > 0 && (
            <div
              className="w-full"
              style={{ height: `calc(var(--u) * ${height})` }}
            >
              <VirtualList
                items={data.accounts}
                estimateSize={ROW_H}
                gap={GAP}
                getItemKey={(a) => a.address}
                className="ph-scroll h-full"
                renderItem={(account) => (
                  <AccountRow
                    account={account}
                    onPick={() => setPicked(account)}
                  />
                )}
              />
            </div>
          )
        )}
      </AuthPage>
      <AnimatePresence initial={false}>
        {picked && (
          <motion.div
            key="consent"
            {...anim.navPush}
            className="absolute inset-0 z-10"
          >
            <MailConsent
              brand={brand}
              account={picked}
              suggestedName={data?.suggestedName}
              onBack={() => setPicked(null)}
              onDone={onDone}
              handleMin={handleMin}
              handleMax={handleMax}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AccountRow({
  account,
  onPick,
}: {
  account: SocialMailAccount;
  onPick: () => void;
}) {
  const lang = useLang();
  const t = useSocialTheme();
  const profile = account.profile;
  return (
    <div className="rounded-[calc(var(--u)*18)]" style={{ background: t.card }}>
      <button
        type="button"
        onClick={onPick}
        className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*18)] pr-[calc(var(--u)*12)] pl-[calc(var(--u)*12)] text-left transition duration-150 hover:bg-[var(--mail-row-hover)] active:scale-98"
        style={
          {
            height: `calc(var(--u) * ${ROW_H})`,
            "--mail-row-hover": t.hover,
            outlineColor: t.accent,
          } as CSSProperties
        }
      >
        {profile ? (
          <Avatar
            src={profile.avatarUrl}
            name={profile.displayName}
            initialSize={17}
            className="size-[calc(var(--u)*44)] shrink-0"
          />
        ) : (
          <span
            className="flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center rounded-full"
            style={{ background: `${t.accent}1f`, color: t.accent }}
          >
            <Mail className="size-[calc(var(--u)*20)]" strokeWidth={2.1} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span
            className="block truncate text-[calc(var(--u)*15)] font-semibold"
            style={{ color: t.text }}
          >
            {account.address}
          </span>
          <span
            className="block truncate text-[calc(var(--u)*13)]"
            style={{ color: profile ? t.muted : t.accent }}
          >
            {profile
              ? lang("UI_SOCIAL_AUTH_MAIL_AS", profile.handle)
              : lang("UI_SOCIAL_AUTH_MAIL_NEW")}
          </span>
        </span>
        <ChevronRight
          className="size-[calc(var(--u)*16)] shrink-0"
          style={{ color: t.muted }}
          strokeWidth={2.3}
        />
      </button>
    </div>
  );
}
