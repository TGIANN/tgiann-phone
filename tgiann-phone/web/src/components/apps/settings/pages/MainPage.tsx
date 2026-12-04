import { useState } from "react";
import { Bell, Command, Grid3x3, Image, Lock, Moon, Palette, PawPrint, Plane, Radar, Settings, Smartphone, Sun, Volume2, VenetianMask } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { usePhoneFormat } from "@/lib/usePhoneFormat";
import { useLang } from "@/hooks/useLang";
import SearchField from "@/components/common/SearchField";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, Row, Section } from "@/components/apps/settings/parts";
import ProfileCard from "@/components/apps/settings/avatar/ProfileCard";
import SettingsSearchResults from "@/components/apps/settings/search/SettingsSearchResults";
import { useQuickToggles } from "@/components/apps/settings/search/useQuickToggles";
import { useFrameSettingHidden } from "@/lib/frameOverride";

export default function MainPage() {
  const formatPhoneNumber = usePhoneFormat();
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const toggles = useQuickToggles();
  const frameHidden = useFrameSettingHidden();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const [query, setQuery] = useState("");
  const email = useAppSelector((s) => s.phone.accountEmail);
  const phoneNumber = useAppSelector((s) => s.phone.phoneNumber);
  const profileName = useAppSelector((s) => s.settings.profileName);
  const streamerOn = useAppSelector((s) => s.settings.streamerMode.on);
  const name = profileName || (email ? email.split("@")[0] : "—");

  return (
    <div className="flex flex-col gap-[calc(var(--u)*20)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)] pt-[calc(var(--u)*4)]">
      {/* large title — scrolls away, the inline title takes over */}
      <h1 className="text-[calc(var(--u)*30)] leading-[calc(var(--u)*38)] font-bold" style={{ color: t.text }}>
        {lang("UI_SET_TITLE")}
      </h1>
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder={lang("UI_SET_SEARCH")}
        clearLabel={lang("UI_SET_SEARCH_CLEAR")}
        className="-mt-[calc(var(--u)*10)]"
        theme={{ bg: dark ? "rgba(118,118,128,0.24)" : "rgba(118,118,128,0.12)", text: t.text, muted: t.muted, placeholder: t.muted, clear: "chip", clearBg: dark ? "#3a3a3c" : "#c7c7cc" }}
      />

      {query.trim() ? (
        <SettingsSearchResults query={query} />
      ) : (
        <>
          <ProfileCard name={name} phoneNumber={phoneNumber ? formatPhoneNumber(phoneNumber) : ""} />

          <Section title={lang("UI_SET_CONNECTIVITY")}>
            <Card>
              <Row icon={Plane} iconBg="#ff9500" label={lang("UI_SET_FLIGHT")} toggle={toggles.flight} />
              <Row icon={Moon} iconBg="#5e5ce6" label={lang("UI_SET_DND")} value={lang(toggles.dnd.on ? "UI_ACTION_ON" : "UI_ACTION_OFF")} onPress={() => dispatch(pushSettingsPage("dnd"))} />
              <Row icon={Radar} iconBg="#32ade6" label={lang("UI_SET_TDROP")} toggle={toggles.tDrop} />
              <Row icon={VenetianMask} iconBg="#8e44ff" label={lang("UI_STREAMER_MODE")} value={lang(streamerOn ? "UI_ACTION_ON" : "UI_ACTION_OFF")} onPress={() => dispatch(pushSettingsPage("streamer"))} divider={false} />
            </Card>
          </Section>

          <Section title={lang("UI_SET_ACCOUNT")}>
            <Card>
              <Row icon={Settings} label={lang("UI_SET_GENERAL")} onPress={() => dispatch(pushSettingsPage("general"))} />
              <Row icon={Lock} label={lang("UI_SET_SECURITY")} onPress={() => dispatch(pushSettingsPage("security"))} divider={false} />
            </Card>
          </Section>

          <Section title={lang("UI_SET_PREFERENCES")}>
            <Card>
              <Row icon={Sun} iconBg="#007aff" label={lang("UI_SET_DISPLAY")} onPress={() => dispatch(pushSettingsPage("display"))} />
              <Row icon={Image} iconBg="#35a9dc" label={lang("UI_SET_WALLPAPERS")} onPress={() => dispatch(pushSettingsPage("wallpapers"))} />
              {!frameHidden && <Row icon={Palette} iconBg="#af52de" label={lang("UI_FRAME_TITLE")} onPress={() => dispatch(pushSettingsPage("frame"))} />}
              <Row icon={PawPrint} iconBg="#ff9f0a" label={lang("UI_PET_TITLE")} onPress={() => dispatch(pushSettingsPage("pet"))} />
              <Row icon={Volume2} iconBg="#ff2d55" label={lang("UI_SET_SOUNDS")} onPress={() => dispatch(pushSettingsPage("sounds"))} />
              <Row icon={Command} iconBg="#0a84ff" label={lang("UI_SET_TGI_KEY")} onPress={() => dispatch(pushSettingsPage("tgiKey"))} />
              <Row icon={Bell} iconBg="#ff3b30" label={lang("UI_SET_NOTIFICATIONS")} onPress={() => dispatch(pushSettingsPage("notifications"))} divider={false} />
            </Card>
          </Section>

          <Section title={lang("UI_SET_SYSTEM")}>
            <Card>
              <Row icon={Smartphone} iconBg="#5856d6" label={lang("UI_SET_SIM")} onPress={() => dispatch(pushSettingsPage("sim"))} />
              <Row icon={Grid3x3} iconBg="#0040dc" label={lang("UI_SET_APPS")} onPress={() => dispatch(pushSettingsPage("apps"))} divider={false} />
            </Card>
          </Section>
        </>
      )}
    </div>
  );
}
