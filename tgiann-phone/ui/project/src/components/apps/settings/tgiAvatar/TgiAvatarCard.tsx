import { faChevronRight, faFaceSmile } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import { decodeTgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarCode";
import { renderTgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarRender";
import { useSettingsTheme } from "@/components/apps/settings/theme";

/** Profile row into the TGI Avatar editor: the saved face (or an empty slot) and create / edit. */
export default function TgiAvatarCard() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const tgiAvatar = decodeTgiAvatar(useAppSelector((s) => s.settings.tgiAvatar));
  return (
    <button
      type="button"
      onClick={() => dispatch(pushSettingsPage("tgiAvatar"))}
      className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] px-[calc(var(--u)*14)] py-[calc(var(--u)*10)] text-left transition-opacity duration-150 active:opacity-70"
      style={{ background: t.card }}
    >
      {tgiAvatar ? (
        <img src={renderTgiAvatar(tgiAvatar)} alt="" draggable={false} className="size-[calc(var(--u)*46)] shrink-0 rounded-full select-none" />
      ) : (
        <span className="flex size-[calc(var(--u)*46)] shrink-0 items-center justify-center rounded-full" style={{ background: t.chipBg, color: t.chipIcon }}>
          <FaIcon icon={faFaceSmile} className="size-[calc(var(--u)*22)]" />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*3)]">
        <span className="text-[calc(var(--u)*16)] font-semibold" style={{ color: t.text }}>
          {lang("UI_TGI_AVATAR_TITLE")}
        </span>
        <span className="truncate text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
          {lang(tgiAvatar ? "UI_TGI_AVATAR_EDIT" : "UI_TGI_AVATAR_CREATE")}
        </span>
      </span>
      <FaIcon icon={faChevronRight} className="size-[calc(var(--u)*13)] shrink-0" style={{ color: t.muted }} />
    </button>
  );
}
