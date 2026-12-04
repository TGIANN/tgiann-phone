import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setProfile } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { encodeTgiAvatar, randomTgiAvatar, type TgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarCode";
import TgiAvatarEditor from "@/components/apps/settings/tgiAvatar/TgiAvatarEditor";
import { usePageNav } from "@/components/setup/stepContext";
import SetupPage from "@/components/setup/SetupPage";

/** Optional TGI Avatar: made here, it becomes the profile photo (when there is none) and a wallpaper choice on the next
 *  step; "Set Up Later" skips it. */
export default function TgiAvatarStep() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { next } = usePageNav();
  const avatarUrl = useAppSelector((s) => s.settings.avatarUrl);
  const [draft, setDraft] = useState<TgiAvatar>(randomTgiAvatar);

  const save = () => {
    const code = encodeTgiAvatar(draft);
    const patch = avatarUrl ? { tgiAvatar: code } : { tgiAvatar: code, avatarUrl: code };
    dispatch(setProfile(patch));
    fetchNui("updateSettings", patch).catch(() => {});
    next();
  };

  return (
    <SetupPage
      title={lang("UI_SETUP_TGI_AVATAR_TITLE")}
      fill
      note={<span className="text-[calc(var(--u)*10)] leading-[calc(var(--u)*13)]">{lang("UI_TGI_AVATAR_CREDIT")}</span>}
      primary={{ label: lang("UI_SETUP_CONTINUE"), onPress: save }}
      secondary={{ label: lang("UI_SETUP_TGI_AVATAR_LATER"), onPress: next }}
    >
      <div className="-mx-[calc(var(--u)*24)] -mt-[calc(var(--u)*14)] flex min-h-0 flex-1 flex-col">
        <TgiAvatarEditor draft={draft} onChange={setDraft} previewSize={112} />
      </div>
    </SetupPage>
  );
}
