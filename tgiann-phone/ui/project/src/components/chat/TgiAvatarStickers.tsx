import { faFaceSmile } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openApp } from "@/store/phoneSlice";
import { pushSettingsPage, resetSettingsApp } from "@/store/settingsAppSlice";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import Tooltip from "@/components/Tooltip";
import { FaIcon } from "@/components/ui/FaIcon";
import { decodeTgiAvatar, encodeTgiAvatar, EXPRESSIONS, stickerOf } from "@lib-shared/tgiAvatar/tgiAvatarCode";
import { renderTgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarRender";
import { useSettingsTheme } from "@/components/apps/settings/theme";

const COLUMNS = 3;

/** TGI Avatar tab of the emoji panel beside the phone: the saved TGI Avatar in every expression; a tap sends that face as a sticker.
 *  Without a TGI Avatar it offers the editor. */
export default function TgiAvatarStickers({ paddingStart, onPick }: { paddingStart: number; onPick: (code: string) => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const tgiAvatar = decodeTgiAvatar(useAppSelector((s) => s.settings.tgiAvatar));

  if (!tgiAvatar)
    return (
      <div className="flex flex-col items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*30)] text-center" style={{ paddingTop: `calc(var(--u) * ${paddingStart + 30})` }}>
        <span className="flex size-[calc(var(--u)*64)] items-center justify-center rounded-full" style={{ background: t.card, color: "#0089ff" }}>
          <FaIcon icon={faFaceSmile} className="size-[calc(var(--u)*30)]" />
        </span>
        <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
          {lang("UI_TGI_AVATAR_STICKERS_EMPTY")}
        </p>
        <button
          type="button"
          onClick={() => {
            dispatch(resetSettingsApp());
            dispatch(openApp("settings"));
            dispatch(pushSettingsPage("tgiAvatar"));
          }}
          className="cursor-pointer rounded-full bg-[#0089ff] px-[calc(var(--u)*20)] py-[calc(var(--u)*10)] text-[calc(var(--u)*15)] font-semibold text-white transition duration-150 hover:opacity-90 active:scale-97"
        >
          {lang("UI_TGI_AVATAR_CREATE")}
        </button>
      </div>
    );

  const stickers = EXPRESSIONS.map((expression) => ({ id: expression.id, face: stickerOf(tgiAvatar, expression) }));
  const rows = Array.from({ length: Math.ceil(stickers.length / COLUMNS) }, (_, i) => stickers.slice(i * COLUMNS, i * COLUMNS + COLUMNS));

  return (
    <VirtualList
      items={rows}
      estimateSize={110}
      gap={6}
      paddingStart={paddingStart}
      paddingEnd={28}
      getItemKey={(row) => row[0].id}
      className="absolute inset-0 px-[calc(var(--u)*16)]"
      renderItem={(row) => (
        <div className="grid grid-cols-3 gap-[calc(var(--u)*6)]">
          {row.map((sticker) => (
            <Tooltip key={sticker.id} label={lang(`UI_TGI_AVATAR_EXPR_${sticker.id.toUpperCase()}`)} className="flex" outside>
              <button
                type="button"
                aria-label={lang(`UI_TGI_AVATAR_EXPR_${sticker.id.toUpperCase()}`)}
                onClick={() => onPick(encodeTgiAvatar(sticker.face))}
                className="aspect-square w-full cursor-pointer rounded-[calc(var(--u)*14)] p-[calc(var(--u)*6)] transition duration-150 hover:bg-[rgba(127,127,127,0.1)] active:scale-94"
              >
                <img src={renderTgiAvatar(sticker.face, false)} alt="" draggable={false} className="size-full select-none" />
              </button>
            </Tooltip>
          ))}
        </div>
      )}
    />
  );
}
