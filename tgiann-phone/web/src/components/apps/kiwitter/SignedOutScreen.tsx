import type { CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Info, Mail } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useSocialTheme } from "@/components/social/socialTheme";
import ResetScreen from "@/components/social/auth/ResetScreen";
import MailLoginScreen from "@/components/social/auth/MailLoginScreen";
import KiwitterMark from "@/components/apps/kiwitter/KiwitterMark";
import OnboardingScreen from "@/components/apps/kiwitter/OnboardingScreen";
import {
  kiwitterSnapshot,
  useKiwitterState,
} from "@/components/apps/kiwitter/useKiwitterLoad";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterAccount } from "@/components/apps/kiwitter/useKiwitterAccount";
import { useKiwitterAuthBrand } from "@/components/apps/kiwitter/kiwitterAuth";
import {
  kiwitterSignin,
  useKiwitterSignin,
} from "@/components/apps/kiwitter/kiwitterSignin";
import AccountList from "@/components/apps/kiwitter/signin/AccountList";
import LoginScreen from "@/components/apps/kiwitter/signin/LoginScreen";

/** No profile signed in: accounts remembered on this phone, Log in with Mail (no password), Log in (with the mailed reset behind "Forgot password?"), Create account until the phone owns the most it may. */
export default function SignedOutScreen() {
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const brand = useKiwitterAuthBrand();
  const limits = useKiwitterState()?.limits;
  const { view, login } = useKiwitterSignin();
  const home = () => kiwitterSignin.show("home");
  const toLogin = (value: string) => kiwitterSignin.show("login", value);
  return (
    <div className="absolute inset-0 overflow-hidden">
      <SignedOutHome
        onMail={() => kiwitterSignin.show("mail")}
        onLogin={() => kiwitterSignin.show("login")}
        onCreate={() => kiwitterSignin.show("create")}
      />
      <AnimatePresence initial={false}>
        {view !== "home" && (
          <motion.div
            key={view === "reset" ? "login" : view}
            {...anim.navPush}
            className="absolute inset-0 z-10"
          >
            {view === "mail" ? (
              <MailLoginScreen
                brand={brand}
                onBack={home}
                onOther={home}
                handleMin={limits?.handleMin}
                handleMax={limits?.handleMax}
                onDone={(res) => {
                  if (!res.profile) return;
                  kiwitterSignin.show("home", "");
                  kiwitterNav.reset();
                  dispatch(kiwitterSnapshot(res));
                }}
              />
            ) : view === "create" ? (
              <OnboardingScreen onBack={home} />
            ) : (
              <LoginScreen
                key={login}
                onBack={home}
                initialLogin={login}
                onForgot={(value) => kiwitterSignin.show("reset", value)}
              />
            )}
          </motion.div>
        )}
        {view === "reset" && (
          <motion.div
            key="reset"
            {...anim.navPush}
            className="absolute inset-0 z-20"
          >
            <ResetScreen
              brand={brand}
              initialLogin={login}
              onBack={() => toLogin(login)}
              onDone={toLogin}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SignedOutHome({
  onMail,
  onLogin,
  onCreate,
}: {
  onMail: () => void;
  onLogin: () => void;
  onCreate: () => void;
}) {
  const lang = useLang();
  const t = useSocialTheme();
  const state = useKiwitterState();
  const account = useKiwitterAccount();
  const accounts = state?.accounts ?? [];
  const canCreate = state?.canCreate === true;
  const profileLimit = state?.profileLimit ?? 0;
  const notice = state?.notice;
  const hasAccounts = accounts.length > 0;

  return (
    <div
      className="absolute inset-0 flex flex-col items-center px-[calc(var(--u)*24)]"
      style={{ background: t.bg }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[55%]"
        style={{
          background: `linear-gradient(180deg, ${t.accent}40 0%, ${t.accent}00 100%)`,
        }}
      />
      <KiwitterMark
        color={t.accent}
        className="relative mt-[calc(var(--u)*78)] size-[calc(var(--u)*46)] shrink-0"
      />
      <div className="relative flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-[calc(var(--u)*12)] pb-[calc(var(--u)*24)] text-center">
        <p
          className="text-[calc(var(--u)*26)] leading-[calc(var(--u)*32)] font-bold tracking-[-0.01em] text-balance"
          style={{ color: t.text }}
        >
          {lang(
            hasAccounts
              ? "UI_SOCIAL_WELCOME_BACK"
              : "UI_KIWITTER_SIGNED_OUT_TITLE",
          )}
        </p>
        <p
          className="max-w-[calc(var(--u)*290)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] text-pretty"
          style={{ color: t.muted }}
        >
          {lang(
            hasAccounts
              ? "UI_KIWITTER_SIGNED_OUT_PICK"
              : "UI_KIWITTER_SIGNED_OUT_DESC",
          )}
        </p>
        {notice && (
          <p
            role="status"
            className="flex w-full items-start gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*16)] px-[calc(var(--u)*14)] py-[calc(var(--u)*12)] text-left text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]"
            style={{ background: `${t.accent}1f`, color: t.body }}
          >
            <Info
              className="mt-[calc(var(--u)*1)] size-[calc(var(--u)*16)] shrink-0"
              style={{ color: t.accent }}
              strokeWidth={2.3}
            />
            {lang(notice)}
          </p>
        )}
        {hasAccounts && (
          <div className="mt-[calc(var(--u)*8)] flex w-full flex-col gap-[calc(var(--u)*8)] text-left">
            <span
              className="px-[calc(var(--u)*4)] text-[calc(var(--u)*13)] font-semibold tracking-[0.02em] uppercase"
              style={{ color: t.muted }}
            >
              {lang("UI_KIWITTER_SAVED_ACCOUNTS")}
            </span>
            <AccountList
              accounts={accounts}
              busy={account.busy}
              onPick={(a) => void account.switchTo(a.id)}
              onForget={(a) => void account.forget(a.id)}
            />
          </div>
        )}
      </div>
      <div className="relative flex w-full flex-col gap-[calc(var(--u)*10)] pb-[calc(var(--u)*40)]">
        <button
          type="button"
          onClick={onMail}
          className="flex h-[calc(var(--u)*48)] w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full text-[calc(var(--u)*17)] font-bold text-white transition duration-150 hover:opacity-90 active:scale-97"
          style={{ background: t.accent }}
        >
          <Mail className="size-[calc(var(--u)*19)]" strokeWidth={2.2} />
          {lang("UI_SOCIAL_AUTH_MAIL_LOGIN")}
        </button>
        <button
          type="button"
          onClick={onLogin}
          className="h-[calc(var(--u)*48)] w-full cursor-pointer rounded-full border text-[calc(var(--u)*17)] font-bold transition duration-150 hover:bg-[var(--kiwitter-create-hover)] active:scale-97"
          style={
            {
              borderColor: t.divider,
              color: t.text,
              "--kiwitter-create-hover": t.hover,
            } as CSSProperties
          }
        >
          {lang("UI_KIWITTER_LOG_IN")}
        </button>
        {canCreate && (
          <button
            type="button"
            onClick={onCreate}
            className="h-[calc(var(--u)*48)] w-full cursor-pointer rounded-full border text-[calc(var(--u)*17)] font-bold transition duration-150 hover:bg-[var(--kiwitter-create-hover)] active:scale-97"
            style={
              {
                borderColor: t.divider,
                color: t.text,
                "--kiwitter-create-hover": t.hover,
              } as CSSProperties
            }
          >
            {lang("UI_KIWITTER_CREATE_ACCOUNT")}
          </button>
        )}
        {!canCreate && profileLimit > 0 && (
          <p
            role="status"
            className="px-[calc(var(--u)*8)] text-center text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] text-pretty"
            style={{ color: t.muted }}
          >
            {lang("UI_KIWITTER_PROFILE_LIMIT", profileLimit)}
          </p>
        )}
      </div>
    </div>
  );
}
