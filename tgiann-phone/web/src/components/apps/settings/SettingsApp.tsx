import type { ComponentType } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { popSettingsPage, type SettingsPage } from "@/store/settingsAppSlice";
import { getAppMeta } from "@/lib/apps";
import { useLang } from "@/hooks/useLang";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { PageHeader } from "@/components/apps/settings/parts";
import NavStack from "@/components/nav/NavStack";
import MainPage from "@/components/apps/settings/pages/MainPage";
import GeneralPage from "@/components/apps/settings/pages/GeneralPage";
import SecurityPage from "@/components/apps/settings/pages/SecurityPage";
import ChangePinPage from "@/components/apps/settings/pages/ChangePinPage";
import PinPage from "@/components/apps/settings/pages/PinPage";
import TgiFacePage from "@/components/apps/settings/pages/TgiFacePage";
import ProfilePage from "@/components/apps/settings/pages/ProfilePage";
import DisplayPage from "@/components/apps/settings/pages/DisplayPage";
import WallpapersPage from "@/components/apps/settings/pages/WallpapersPage";
import SoundsPage from "@/components/apps/settings/pages/SoundsPage";
import DndPage from "@/components/apps/settings/pages/DndPage";
import NotificationsPage from "@/components/apps/settings/pages/NotificationsPage";
import SimPage from "@/components/apps/settings/pages/SimPage";
import AppsPage from "@/components/apps/settings/pages/AppsPage";
import AppDetailPage from "@/components/apps/settings/pages/AppDetailPage";
import AppNotifPage from "@/components/apps/settings/pages/AppNotifPage";
import LanguagePage from "@/components/apps/settings/pages/LanguagePage";
import ContactsPage from "@/components/apps/settings/pages/ContactsPage";
import AnimationsPage from "@/components/apps/settings/pages/AnimationsPage";
import GlassPage from "@/components/apps/settings/pages/GlassPage";
import StreamerPage from "@/components/apps/settings/pages/StreamerPage";
import ResetPage from "@/components/apps/settings/pages/ResetPage";
import FramePage from "@/components/apps/settings/pages/FramePage";
import PetPage from "@/components/apps/settings/pages/PetPage";
import TgiKeyPage from "@/components/apps/settings/pages/TgiKeyPage";
import ActionAppPage from "@/components/apps/settings/pages/ActionAppPage";
import TgiAvatarEditorPage from "@/components/apps/settings/tgiAvatar/TgiAvatarEditorPage";

const PAGES: Record<SettingsPage, ComponentType> = {
  main: MainPage,
  general: GeneralPage,
  security: SecurityPage,
  changePin: ChangePinPage,
  pinSettings: PinPage,
  tgiFace: TgiFacePage,
  profile: ProfilePage,
  display: DisplayPage,
  wallpapers: WallpapersPage,
  sounds: SoundsPage,
  dnd: DndPage,
  notifications: NotificationsPage,
  sim: SimPage,
  apps: AppsPage,
  appDetail: AppDetailPage,
  appNotifs: AppNotifPage,
  language: LanguagePage,
  contacts: ContactsPage,
  animations: AnimationsPage,
  glass: GlassPage,
  streamer: StreamerPage,
  reset: ResetPage,
  frame: FramePage,
  pet: PetPage,
  tgiKey: TgiKeyPage,
  actionApp: ActionAppPage,
  tgiAvatar: TgiAvatarEditorPage,
};

const TITLE_KEYS: Record<SettingsPage, string> = {
  main: "UI_SET_TITLE",
  general: "UI_SET_GENERAL",
  security: "UI_SET_SECURITY",
  changePin: "UI_SET_PIN_CODE",
  pinSettings: "UI_SET_PIN_CODE",
  tgiFace: "UI_SET_TGIFACE",
  profile: "UI_SET_PROFILE",
  display: "UI_SET_DISPLAY_TITLE",
  wallpapers: "UI_SET_WALLPAPERS",
  sounds: "UI_SET_SOUNDS",
  dnd: "UI_SET_DND",
  notifications: "UI_SET_NOTIFICATIONS",
  sim: "UI_SET_SIM",
  apps: "UI_SET_APPS",
  appDetail: "UI_SET_APPS",
  appNotifs: "UI_SET_NOTIFICATIONS",
  language: "UI_SET_LANGUAGE",
  contacts: "UI_SET_CONTACTS",
  animations: "UI_SETUP_MOTION",
  glass: "UI_SET_GLASS_TITLE",
  streamer: "UI_STREAMER_MODE",
  reset: "UI_RESET_TITLE",
  frame: "UI_FRAME_TITLE",
  pet: "UI_PET_TITLE",
  tgiKey: "UI_SET_TGI_KEY",
  actionApp: "UI_ACTION_CHOOSE_APP",
  tgiAvatar: "UI_TGI_AVATAR_TITLE",
};

/** One settings page with its own header: the main list or a pushed sub page. */
function SettingsPageScreen({ page }: { page: SettingsPage }) {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const selectedAppId = useAppSelector((s) => s.settingsApp.selectedAppId);
  const edge = useScrollEdge(page);
  const title = page === "appDetail" && selectedAppId ? getAppMeta(selectedAppId).label : lang(TITLE_KEYS[page]);
  const isSub = page !== "main";
  const Page = PAGES[page];
  // TGI Key is a black stage in every theme
  const immersive = page === "tgiKey";
  // The TGI Avatar editor lays itself out: fixed preview and tabs, only its tile grid scrolls
  const fixed = page === "tgiAvatar";
  const bg = immersive ? "#000000" : t.bg;

  return (
    <div className="absolute inset-0 overflow-hidden transition-colors duration-200" style={{ background: bg }}>
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={bg} color={immersive ? "#ffffff" : t.text} title={isSub ? undefined : title} />
      {isSub && (
        <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*56)] z-20">
          <PageHeader title={title} dark={immersive} onBack={() => dispatch(popSettingsPage())} />
        </div>
      )}
      {fixed ? (
        <Page />
      ) : (
        <div
          onScroll={edge.onScroll}
          className={isSub ? "absolute inset-0 overflow-y-auto pt-[calc(var(--u)*132)] [&::-webkit-scrollbar]:hidden" : "absolute inset-0 overflow-y-auto pt-[calc(var(--u)*76)] [&::-webkit-scrollbar]:hidden"}
        >
          <Page />
        </div>
      )}
    </div>
  );
}

export default function SettingsApp() {
  const stack = useAppSelector((s) => s.settingsApp.stack);
  const screens = stack.slice(1).map((page, i) => ({ key: `${i}-${page}`, node: <SettingsPageScreen page={page} /> }));

  return (
    <NavStack screens={screens}>
      <SettingsPageScreen page={stack[0]} />
    </NavStack>
  );
}
