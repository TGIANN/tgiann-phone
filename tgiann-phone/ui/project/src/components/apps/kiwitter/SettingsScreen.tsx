import { useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { setProfile } from "@/store/socialSlice";
import { MapPin, Text, UserRound } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { openCameraForCapture } from "@/lib/cameraCapture";
import SocialTopBar, {
  SOCIAL_TOPBAR_H,
} from "@/components/social/SocialTopBar";
import NameBadge from "@/components/social/NameBadge";
import { useSocialTheme } from "@/components/social/socialTheme";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { saveKiwitterProfile } from "@/components/apps/kiwitter/kiwitterProfileSave";
import { useKiwitterAccount } from "@/components/apps/kiwitter/useKiwitterAccount";
import ImageSourceSheet from "@/components/apps/kiwitter/ImageSourceSheet";
import ProfileMediaEditor from "@/components/apps/kiwitter/ProfileMediaEditor";
import SettingsGroup from "@/components/apps/kiwitter/settings/SettingsGroup";
import SettingsRow from "@/components/apps/kiwitter/settings/SettingsRow";
import SettingsSections from "@/components/apps/kiwitter/settings/SettingsSections";
import EditFieldSheet, {
  type EditFieldSpec,
} from "@/components/apps/kiwitter/settings/EditFieldSheet";
import DeleteAccountSheet from "@/components/apps/kiwitter/settings/DeleteAccountSheet";
import PasswordSheet from "@/components/apps/kiwitter/settings/PasswordSheet";
import PasswordBanner from "@/components/apps/kiwitter/settings/PasswordBanner";
import SwitchAccountSheet from "@/components/apps/kiwitter/settings/SwitchAccountSheet";
import EmailSheet from "@/components/social/auth/EmailSheet";
import { authFlows } from "@/components/social/auth/authFlowStore";
import { useKiwitterAuthBrand } from "@/components/apps/kiwitter/kiwitterAuth";
import {
  useKiwitterState,
  useKiwitterToast,
} from "@/components/apps/kiwitter/useKiwitterLoad";
import type { SocialProfile } from "@/types/social";

const NAME_MAX = 40;
const LOCATION_MAX = 40;
const NAME_COLOR = "#1d9bf0";
const BIO_COLOR = "#7856ff";
const LOCATION_COLOR = "#00ba7c";

type ImageField = "avatarUrl" | "bannerUrl";
type TextField = "displayName" | "bio" | "location";

/** Own account settings: banner/avatar on top, then inset cards; each field saves from its own sheet. */
export default function SettingsScreen() {
  const state = useKiwitterState();
  const profile = state?.profile;
  if (!profile) return null;
  return (
    <SettingsBody
      profile={profile}
      owned={state.owned}
      bioMax={state.limits?.bioMax ?? 160}
      blockedCount={state.blocked?.length}
    />
  );
}

function SettingsBody({
  profile,
  owned,
  bioMax,
  blockedCount,
}: {
  profile: SocialProfile;
  owned: boolean;
  bioMax: number;
  blockedCount?: number;
}) {
  const lang = useLang();
  const t = useSocialTheme();
  const account = useKiwitterAccount();
  const [edit, setEdit] = useState<
    (EditFieldSpec & { field: TextField }) | null
  >(null);
  const [imageField, setImageField] = useState<ImageField>("avatarUrl");
  const [imageOpen, setImageOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  // A code sent before a trip to Mail reopens the e-mail sheet on its code step
  const [emailOpen, setEmailOpen] = useState(
    () => owned && authFlows.get(KIWITTER_APP, "email") !== undefined,
  );
  const dispatch = useAppDispatch();
  const brand = useKiwitterAuthBrand();
  const toast = useKiwitterToast();

  const notSet = lang("UI_SOCIAL_NOT_SET");
  const saveImage = (field: ImageField, url: string) =>
    void saveKiwitterProfile({ [field]: url });
  // The camera unmounts the app: the shot is saved by the store-bound helper
  const camera = (field: ImageField) =>
    openCameraForCapture(KIWITTER_APP, (url) => saveImage(field, url));

  const open = (field: TextField) => {
    if (field === "displayName")
      setEdit({
        field,
        title: lang("UI_SOCIAL_DISPLAY_NAME"),
        value: profile.displayName,
        maxLength: NAME_MAX,
        required: true,
      });
    if (field === "bio")
      setEdit({
        field,
        title: lang("UI_SOCIAL_BIO"),
        value: profile.bio ?? "",
        maxLength: bioMax,
        multiline: true,
      });
    if (field === "location")
      setEdit({
        field,
        title: lang("UI_SOCIAL_LOCATION"),
        value: profile.location ?? "",
        maxLength: LOCATION_MAX,
      });
  };

  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{ background: t.bg }}
    >
      <div
        className="ph-scroll isolate min-h-0 flex-1 overflow-y-auto pb-[calc(var(--u)*40)]"
        style={{ paddingTop: `calc(var(--u) * ${SOCIAL_TOPBAR_H})` }}
      >
        <ProfileMediaEditor
          name={profile.displayName}
          avatarUrl={profile.avatarUrl ?? ""}
          bannerUrl={profile.bannerUrl ?? ""}
          changeLabel={lang("UI_SOCIAL_UPLOAD_IMAGE")}
          clearLabel={lang("UI_SOCIAL_COMPOSE_REMOVE_IMAGE")}
          onPick={(field) => {
            setImageField(field);
            setImageOpen(true);
          }}
          onClear={(field) => saveImage(field, "")}
        />
        <div className="flex min-w-0 flex-col px-[calc(var(--u)*20)] pt-[calc(var(--u)*8)]">
          <NameBadge profile={profile} size={20} />
          <span
            className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]"
            style={{ color: t.muted }}
          >
            @{profile.handle}
          </span>
        </div>
        <div className="flex flex-col gap-[calc(var(--u)*22)] px-[calc(var(--u)*16)] pt-[calc(var(--u)*22)]">
          {owned && !profile.hasPassword && (
            <PasswordBanner onSet={() => setPasswordOpen(true)} />
          )}
          <SettingsGroup caption={lang("UI_SOCIAL_SETTINGS_PROFILE_CAPTION")}>
            <SettingsRow
              icon={UserRound}
              color={NAME_COLOR}
              title={lang("UI_SOCIAL_DISPLAY_NAME")}
              value={profile.displayName}
              onPress={() => open("displayName")}
            />
            <SettingsRow
              icon={Text}
              color={BIO_COLOR}
              title={lang("UI_SOCIAL_BIO")}
              value={profile.bio || notSet}
              stacked
              onPress={() => open("bio")}
            />
            <SettingsRow
              icon={MapPin}
              color={LOCATION_COLOR}
              title={lang("UI_SOCIAL_LOCATION")}
              value={profile.location || notSet}
              onPress={() => open("location")}
            />
          </SettingsGroup>
          <SettingsSections
            profile={profile}
            owned={owned}
            blockedCount={blockedCount}
            onPassword={() => setPasswordOpen(true)}
            onEmail={() => setEmailOpen(true)}
            onSwitch={() => setSwitchOpen(true)}
            onDelete={() => setDeleteOpen(true)}
          />
        </div>
      </div>
      <SocialTopBar
        title={lang("UI_SOCIAL_MENU_SETTINGS")}
        onBack={kiwitterNav.pop}
        backLabel={lang("UI_SOCIAL_BACK")}
      />
      <EditFieldSheet
        spec={edit}
        onClose={() => setEdit(null)}
        onSave={(value) =>
          edit
            ? saveKiwitterProfile({ [edit.field]: value })
            : Promise.resolve(false)
        }
      />
      <ImageSourceSheet
        open={imageOpen}
        onClose={() => setImageOpen(false)}
        onPick={(url) => saveImage(imageField, url)}
        onCamera={() => camera(imageField)}
      />
      <DeleteAccountSheet
        open={deleteOpen}
        handle={profile.handle}
        busy={account.busy}
        onClose={() => setDeleteOpen(false)}
        onConfirm={(typed) =>
          void account
            .deleteAccount(typed)
            .then((ok) => ok && setDeleteOpen(false))
        }
      />
      <PasswordSheet
        open={passwordOpen}
        hasPassword={profile.hasPassword === true}
        onClose={() => setPasswordOpen(false)}
      />
      <SwitchAccountSheet
        open={switchOpen}
        onClose={() => setSwitchOpen(false)}
      />
      <EmailSheet
        open={emailOpen}
        brand={brand}
        current={profile.email ?? null}
        onClose={() => setEmailOpen(false)}
        onSaved={(res) => {
          setEmailOpen(false);
          dispatch(
            setProfile({
              app: KIWITTER_APP,
              profile: res.profile ?? {
                ...profile,
                email: res.email,
                hasEmail: true,
              },
              own: true,
            }),
          );
          toast({
            ok: true,
            message: res.message ?? "UI_SOCIAL_AUTH_EMAIL_SAVED",
          });
        }}
      />
    </div>
  );
}
