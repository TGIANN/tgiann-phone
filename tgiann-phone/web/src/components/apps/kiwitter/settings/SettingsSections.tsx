import {
  ArrowLeftRight,
  Award,
  BadgeCheck,
  Crown,
  KeyRound,
  LogOut,
  Mail,
  Trash2,
  UserRoundX,
} from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import BadgeSeal from "@/components/social/BadgeSeal";
import { BADGES, primaryBadge } from "@/components/social/badges";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { planDate } from "@/components/apps/kiwitter/usePlan";
import SettingsGroup from "@/components/apps/kiwitter/settings/SettingsGroup";
import SettingsRow from "@/components/apps/kiwitter/settings/SettingsRow";
import NotifySettings from "@/components/apps/kiwitter/settings/NotifySettings";
import type { SocialProfile } from "@/types/social";

const BADGE_COLOR = "#f5b400";
const PRIVACY_COLOR = "#8b98a5";
const PASSWORD_COLOR = "#00ba7c";
const SWITCH_COLOR = "#7856ff";
const EMAIL_COLOR = "#1d9bf0";

interface SettingsSectionsProps {
  profile: SocialProfile;
  /** Created on this phone: premium, password and deletion are shown. */
  owned: boolean;
  /** Known once the block list was fetched. */
  blockedCount?: number;
  onPassword: () => void;
  onEmail: () => void;
  onSwitch: () => void;
  onDelete: () => void;
}

/** Subscription, appearance, privacy and account cards under the profile card. */
export default function SettingsSections({
  profile,
  owned,
  blockedCount,
  onPassword,
  onEmail,
  onSwitch,
  onDelete,
}: SettingsSectionsProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const badge = primaryBadge(profile);

  const planState = (
    on: boolean,
    admin?: boolean,
    lifetime?: boolean,
    until?: number | null,
  ) =>
    admin
      ? lang("UI_SOCIAL_PLAN_GRANTED")
      : lifetime
        ? lang("UI_SOCIAL_PLAN_LIFETIME")
        : on && until
          ? lang("UI_SOCIAL_PLAN_ACTIVE_UNTIL", planDate(until))
          : lang("UI_SOCIAL_PLAN_NOT_ACTIVE");
  const premiumState = planState(
    profile.premium,
    profile.premiumAdmin,
    profile.premiumLifetime,
    profile.premiumUntil,
  );
  const verifiedState = planState(
    profile.verified,
    profile.verifiedAdmin,
    profile.verifiedLifetime,
    profile.verifiedUntil,
  );

  return (
    <>
      {owned && (
        <SettingsGroup caption={lang("UI_SOCIAL_SETTINGS_PREMIUM_CAPTION")}>
          <SettingsRow
            icon={Crown}
            color={t.accent}
            title={lang("UI_SOCIAL_PREMIUM")}
            value={premiumState}
            stacked
            onPress={() => kiwitterNav.push({ kind: "premium" })}
          />
          <SettingsRow
            icon={BadgeCheck}
            color={t.accent}
            title={lang("UI_SOCIAL_VERIFIED")}
            value={verifiedState}
            stacked
            onPress={() => kiwitterNav.push({ kind: "verified" })}
          />
        </SettingsGroup>
      )}
      <SettingsGroup caption={lang("UI_SOCIAL_SETTINGS_APPEARANCE")}>
        <SettingsRow
          icon={Award}
          color={BADGE_COLOR}
          title={lang("UI_SOCIAL_BADGE_PREF")}
          lead={
            badge ? (
              <BadgeSeal badge={badge} size="calc(var(--u) * 17)" />
            ) : undefined
          }
          value={
            badge ? lang(BADGES[badge].langKey) : lang("UI_SOCIAL_NOT_SET")
          }
          onPress={() => kiwitterNav.push({ kind: "badges" })}
        />
      </SettingsGroup>
      <NotifySettings />
      <SettingsGroup caption={lang("UI_SOCIAL_SETTINGS_PRIVACY")}>
        <SettingsRow
          icon={UserRoundX}
          color={PRIVACY_COLOR}
          title={lang("UI_SOCIAL_BLOCKED_ACCOUNTS")}
          value={
            blockedCount !== undefined && blockedCount > 0
              ? String(blockedCount)
              : undefined
          }
          onPress={() => kiwitterNav.push({ kind: "blocked" })}
        />
      </SettingsGroup>
      <div className="flex flex-col gap-[calc(var(--u)*8)]">
        <SettingsGroup caption={lang("UI_SOCIAL_SETTINGS_ACCOUNT")}>
          {owned && (
            <SettingsRow
              icon={Mail}
              color={EMAIL_COLOR}
              title={lang("UI_SOCIAL_AUTH_EMAIL")}
              value={profile.email || lang("UI_SOCIAL_AUTH_ADD_EMAIL")}
              onPress={onEmail}
            />
          )}
          {owned && (
            <SettingsRow
              icon={KeyRound}
              color={PASSWORD_COLOR}
              title={lang("UI_KIWITTER_PASSWORD")}
              value={lang(
                profile.hasPassword
                  ? "UI_KIWITTER_PASSWORD_ON"
                  : "UI_SOCIAL_NOT_SET",
              )}
              onPress={onPassword}
            />
          )}
          <SettingsRow
            icon={ArrowLeftRight}
            color={SWITCH_COLOR}
            title={lang("UI_KIWITTER_SWITCH_ACCOUNT")}
            onPress={onSwitch}
          />
          <SettingsRow
            icon={LogOut}
            color={t.danger}
            title={lang("UI_SOCIAL_SIGN_OUT")}
            danger
            chevron={false}
            onPress={() => kiwitterNav.setSignOut(true)}
          />
          {owned && (
            <SettingsRow
              icon={Trash2}
              color={t.danger}
              title={lang("UI_SOCIAL_DELETE_ACCOUNT")}
              danger
              chevron={false}
              onPress={onDelete}
            />
          )}
        </SettingsGroup>
        {!owned && (
          <p
            className="px-[calc(var(--u)*16)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)] text-pretty"
            style={{ color: t.muted }}
          >
            {lang("UI_KIWITTER_NOT_OWNER_NOTE")}
          </p>
        )}
      </div>
    </>
  );
}
