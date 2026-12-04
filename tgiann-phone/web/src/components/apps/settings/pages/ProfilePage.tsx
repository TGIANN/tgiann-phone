import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { Camera, Share2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setProfile } from "@/store/settingsSlice";
import { useRequestTDrop } from "@/hooks/useRequestTDrop";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card } from "@/components/apps/settings/parts";
import AvatarActionSheet from "@/components/apps/settings/avatar/AvatarActionSheet";
import PhotoSharingCard from "@/components/apps/settings/avatar/PhotoSharingCard";
import TgiAvatarCard from "@/components/apps/settings/tgiAvatar/TgiAvatarCard";
import Avatar from "@/components/Avatar";
import Tooltip from "@/components/Tooltip";

export default function ProfilePage() {
  const dispatch = useAppDispatch();
  const requestTDrop = useRequestTDrop();
  const t = useSettingsTheme();
  const lang = useLang();
  const email = useAppSelector((s) => s.phone.accountEmail);
  const myNumber = useAppSelector((s) => s.phone.phoneNumber);
  const simEnabled = useAppSelector((s) => s.phone.simEnabled);
  const profileName = useAppSelector((s) => s.settings.profileName);
  const avatarUrl = useAppSelector((s) => s.settings.avatarUrl);

  const [nameDraft, setNameDraft] = useState(profileName);
  const [sheetOpen, setSheetOpen] = useState(false);

  const fallbackName = email ? email.split("@")[0] : "—";
  const shownName = nameDraft.trim() || fallbackName;
  const dirty = nameDraft !== profileName;

  const save = () => {
    const name = nameDraft.trim().slice(0, 40);
    setNameDraft(name);
    dispatch(setProfile({ profileName: name }));
    fetchNui("updateSettings", { profileName: name }).catch(() => {});
  };

  const inputClass =
    "w-full bg-transparent text-[calc(var(--u)*15)] font-medium outline-none placeholder:opacity-40";

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <div className="flex flex-col items-center gap-[calc(var(--u)*10)] pt-[calc(var(--u)*6)]">
        <Tooltip label={lang("UI_AVATAR_CHANGE")} side="bottom">
          <button
            type="button"
            aria-label={lang("UI_AVATAR_CHANGE")}
            onClick={() => setSheetOpen(true)}
            className="relative cursor-pointer rounded-full outline-none transition duration-150 hover:opacity-90 active:scale-96"
          >
            <Avatar src={avatarUrl || undefined} name={shownName} initialSize={38} className="size-[calc(var(--u)*96)]" />
            <span
              className="absolute bottom-0 right-0 flex size-[calc(var(--u)*30)] items-center justify-center rounded-full bg-[#0089ff] text-white"
              style={{ boxShadow: `0 0 0 calc(var(--u)*3) ${t.bg}` }}
            >
              <Camera className="w-[calc(var(--u)*15)]" strokeWidth={2.2} />
            </span>
          </button>
        </Tooltip>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="cursor-pointer text-[calc(var(--u)*14)] font-medium text-[#0089ff] transition-opacity duration-150 hover:opacity-80 active:opacity-60"
        >
          {lang("UI_AVATAR_CHANGE")}
        </button>
      </div>

      <Card>
        <div className="flex h-[calc(var(--u)*52)] items-center gap-[calc(var(--u)*12)]">
          <span className="w-[calc(var(--u)*60)] shrink-0 text-[calc(var(--u)*14)] font-medium" style={{ color: t.muted }}>
            {lang("UI_SET_PROFILE_NAME")}
          </span>
          <input
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            maxLength={40}
            placeholder={fallbackName}
            className={inputClass}
            style={{ color: t.text }}
          />
        </div>
      </Card>

      <TgiAvatarCard />

      <PhotoSharingCard />

      <button
        onClick={save}
        disabled={!dirty}
        className="w-full cursor-pointer rounded-full bg-[#0089ff] py-[calc(var(--u)*14)] text-[calc(var(--u)*16)] font-semibold text-white transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default disabled:opacity-40"
      >
        {lang("UI_SET_SAVE")}
      </button>

      {myNumber ? (
        <button
          onClick={() => requestTDrop({ kind: "number", name: shownName, number: myNumber })}
          className="flex w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full py-[calc(var(--u)*14)] text-[calc(var(--u)*16)] font-semibold text-[#0089ff] transition duration-150 hover:opacity-80 active:scale-97"
          style={{ background: t.card }}
        >
          <Share2 className="w-[calc(var(--u)*18)]" strokeWidth={2} />
          {lang("UI_TDROP_SHARE_MY_NUMBER")}
        </button>
      ) : (
        // SIM mode without a SIM: no number to share — say why instead of hiding
        simEnabled && (
          <div className="flex flex-col items-center gap-[calc(var(--u)*6)]">
            <button
              disabled
              className="flex w-full cursor-default items-center justify-center gap-[calc(var(--u)*8)] rounded-full py-[calc(var(--u)*14)] text-[calc(var(--u)*16)] font-semibold text-[#0089ff] opacity-40"
              style={{ background: t.card }}
            >
              <Share2 className="w-[calc(var(--u)*18)]" strokeWidth={2} />
              {lang("UI_TDROP_SHARE_MY_NUMBER")}
            </button>
            <p className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
              {lang("UI_TDROP_NO_SIM")}
            </p>
          </div>
        )
      )}

      <AvatarActionSheet open={sheetOpen} onClose={() => setSheetOpen(false)} name={shownName} />
    </div>
  );
}
