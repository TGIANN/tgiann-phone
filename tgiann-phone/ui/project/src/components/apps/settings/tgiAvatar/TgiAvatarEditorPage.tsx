import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setProfile } from "@/store/settingsSlice";
import { popSettingsPage } from "@/store/settingsAppSlice";
import { useLang } from "@/hooks/useLang";
import { decodeTgiAvatar, encodeTgiAvatar, isTgiAvatarCode, DEFAULT_TGI_AVATAR, type TgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarCode";
import TgiAvatarEditor from "@/components/apps/settings/tgiAvatar/TgiAvatarEditor";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Switch } from "@/components/apps/settings/parts";

const ACCENT = "#0089ff";

/** Settings > TGI Avatar: the editor, then save (optionally as the profile photo). */
export default function TgiAvatarEditorPage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const saved = useAppSelector((s) => s.settings.tgiAvatar);
  const avatarUrl = useAppSelector((s) => s.settings.avatarUrl);
  const [draft, setDraft] = useState<TgiAvatar>(() => decodeTgiAvatar(saved) ?? DEFAULT_TGI_AVATAR);
  const [asPhoto, setAsPhoto] = useState(!avatarUrl || isTgiAvatarCode(avatarUrl));

  const save = () => {
    const code = encodeTgiAvatar(draft);
    const patch = asPhoto ? { tgiAvatar: code, avatarUrl: code } : { tgiAvatar: code };
    dispatch(setProfile(patch));
    fetchNui("updateSettings", patch).catch(() => {});
    dispatch(popSettingsPage());
  };

  return (
    <div className="absolute inset-x-0 top-[calc(var(--u)*132)] bottom-0 flex flex-col">
      <TgiAvatarEditor draft={draft} onChange={setDraft} />
      <div className="flex shrink-0 flex-col gap-[calc(var(--u)*10)] px-[calc(var(--u)*16)] pt-[calc(var(--u)*10)] pb-[calc(var(--u)*30)]" style={{ borderTop: `1px solid ${t.divider}` }}>
        <button type="button" onClick={() => setAsPhoto(!asPhoto)} className="flex cursor-pointer items-center justify-between text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
          {lang("UI_TGI_AVATAR_AS_PHOTO")}
          <Switch on={asPhoto} />
        </button>
        <button
          type="button"
          onClick={save}
          className="w-full cursor-pointer rounded-full py-[calc(var(--u)*14)] text-[calc(var(--u)*16)] font-semibold text-white transition duration-150 hover:opacity-90 active:scale-97"
          style={{ background: ACCENT }}
        >
          {lang("UI_TGI_AVATAR_SAVE")}
        </button>
        <p className="text-center text-[calc(var(--u)*10)] leading-[calc(var(--u)*13)]" style={{ color: t.muted }}>
          {lang("UI_TGI_AVATAR_CREDIT")}
        </p>
      </div>
    </div>
  );
}
