import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setProfile } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card } from "@/components/apps/settings/parts";
import Segmented from "@/components/common/Segmented";
import type { PhotoSharing } from "@/types/phone";

/** Who sees the account photo on their phone (calls, messages, contacts). */
export default function PhotoSharingCard() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const sharing = useAppSelector((s) => s.settings.photoSharing);

  const change = (photoSharing: PhotoSharing) => {
    if (photoSharing === sharing) return;
    dispatch(setProfile({ photoSharing }));
    fetchNui("updateSettings", { photoSharing }).catch(() => {});
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)]">
      <Card>
        <div className="flex h-[calc(var(--u)*56)] items-center gap-[calc(var(--u)*12)]">
          <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
            {lang("UI_SET_PHOTO_SHARING")}
          </span>
          <Segmented<PhotoSharing>
            value={sharing}
            onChange={change}
            options={[
              { value: "everyone", label: lang("UI_SET_PHOTO_SHARING_EVERYONE") },
              { value: "off", label: lang("UI_SET_PHOTO_SHARING_OFF") },
            ]}
            theme={{ track: t.bg, thumb: "#0089ff", text: t.muted, activeText: "#ffffff", hoverText: t.text }}
            size="sm"
            className="w-[calc(var(--u)*170)] shrink-0"
          />
        </div>
      </Card>
      <p className="px-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
        {lang(sharing === "off" ? "UI_SET_PHOTO_SHARING_DESC_OFF" : "UI_SET_PHOTO_SHARING_DESC_EVERYONE")}
      </p>
    </div>
  );
}
