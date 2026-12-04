import { maskEmail, useStreamerHides } from "@/lib/streamer";
import { BookUser, Languages, RotateCcw } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { usePhoneFormat } from "@/lib/usePhoneFormat";
import { OS_NAME, PHONE_MODEL } from "@/lib/brand";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, InfoRow, Row } from "@/components/apps/settings/parts";
import Avatar from "@/components/Avatar";
import { useContactStores } from "@/components/apps/phone/useContactStores";

export default function GeneralPage() {
  const formatPhoneNumber = usePhoneFormat();
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const rawEmail = useAppSelector((s) => s.phone.accountEmail);
  const hideEmail = useStreamerHides("emails");
  const email = rawEmail && hideEmail ? maskEmail(rawEmail) : rawEmail;
  const phoneNumber = useAppSelector((s) => s.phone.phoneNumber);
  const currentLang = useAppSelector((s) => s.lang.current);
  const version = useAppSelector((s) => s.phone.version);
  const simOperator = useAppSelector((s) => s.phone.simOperator);
  const profileName = useAppSelector((s) => s.settings.profileName);
  const avatarUrl = useAppSelector((s) => s.settings.avatarUrl);
  const { defaultStore } = useContactStores();
  const name = profileName || (email ? email.split("@")[0] : "—");

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <Card>
        <button
          onClick={() => dispatch(pushSettingsPage("profile"))}
          className="flex h-[calc(var(--u)*84)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] outline-none transition duration-150 active:opacity-60"
        >
          <Avatar src={avatarUrl || undefined} name={name} className="size-[calc(var(--u)*52)] shrink-0" />
          <span className="flex flex-col items-start">
            <span className="text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
              {name}
            </span>
            <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*18)] font-medium" style={{ color: t.muted }}>
              {email ?? ""}
            </span>
          </span>
        </button>
      </Card>
      <Card>
        <Row
          icon={Languages}
          label={lang("UI_SET_LANGUAGE")}
          description={lang("UI_SET_LANGUAGE_DESC")}
          value={(currentLang ?? "").toUpperCase()}
          onPress={() => dispatch(pushSettingsPage("language"))}
        />
        <Row
          icon={BookUser}
          label={lang("UI_SET_CONTACTS")}
          description={lang("UI_SET_CONTACTS_DESC")}
          value={lang(defaultStore === "sim" ? "UI_CT_STORE_SIM" : defaultStore === "phone" ? "UI_CT_STORE_PHONE" : "UI_CT_STORE_ACCOUNT")}
          onPress={() => dispatch(pushSettingsPage("contacts"))}
          divider={false}
        />
      </Card>
      <Card>
        <InfoRow label={lang("UI_SET_INFO_PHONE")} value={PHONE_MODEL} />
        <InfoRow label={lang("UI_SET_INFO_OS")} value={OS_NAME} />
        <InfoRow label={lang("UI_SET_INFO_SIM")} value={simOperator} />
        <InfoRow label={lang("UI_SET_INFO_NUMBER")} value={phoneNumber ? formatPhoneNumber(phoneNumber) : "—"} copy={phoneNumber || undefined} />
        <InfoRow label={lang("UI_SET_INFO_EMAIL")} value={email ?? "—"} copy={email || undefined} />
        <InfoRow label={lang("UI_SET_STORAGE")} value="23.4 GB / 128 GB" />
        <InfoRow label={lang("UI_SET_VERSION")} value={version || "—"} divider={false} />
      </Card>
      <Card>
        <Row icon={RotateCcw} label={lang("UI_RESET_TITLE")} onPress={() => dispatch(pushSettingsPage("reset"))} divider={false} />
      </Card>
    </div>
  );
}
