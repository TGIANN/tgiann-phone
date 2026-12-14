import { useState } from "react";
import { faShuffle } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import VirtualList from "@/components/VirtualList";
import Tooltip from "@/components/Tooltip";
import { FaIcon } from "@/components/ui/FaIcon";
import { randomTgiAvatar, type TgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarCode";
import { renderTgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarRender";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { TGI_AVATAR_CATEGORIES } from "@/components/apps/settings/tgiAvatar/tgiAvatarCategories";
import { BlockLabel, SwatchRow, TileRow } from "@/components/apps/settings/tgiAvatar/TgiAvatarRows";
import { editorRows } from "@/components/apps/settings/tgiAvatar/tgiAvatarRowsModel";

const ACCENT = "#0089ff";

/** TGI Avatar editing core (Settings page and the setup step): live preview with shuffle, one icon tab per part and
 *  that part's tiles or colors; only the tile grid scrolls. */
export default function TgiAvatarEditor({ draft, onChange, previewSize = 150 }: { draft: TgiAvatar; onChange: (tgiAvatar: TgiAvatar) => void; previewSize?: number }) {
  const t = useSettingsTheme();
  const lang = useLang();
  const [categoryId, setCategoryId] = useState(TGI_AVATAR_CATEGORIES[0].id);
  const category = TGI_AVATAR_CATEGORIES.find((c) => c.id === categoryId) ?? TGI_AVATAR_CATEGORIES[0];
  const rows = editorRows(category, draft, onChange, lang);

  return (
    <>
      <div className="relative flex shrink-0 justify-center pb-[calc(var(--u)*14)]">
        <img src={renderTgiAvatar(draft)} alt="" draggable={false} className="rounded-full select-none" style={{ width: `calc(var(--u) * ${previewSize})`, height: `calc(var(--u) * ${previewSize})` }} />
        <Tooltip label={lang("UI_TGI_AVATAR_SHUFFLE")} className="absolute right-[calc(var(--u)*40)] bottom-[calc(var(--u)*18)] flex">
          <button
            type="button"
            aria-label={lang("UI_TGI_AVATAR_SHUFFLE")}
            onClick={() => onChange(randomTgiAvatar())}
            className="flex size-[calc(var(--u)*40)] cursor-pointer items-center justify-center rounded-full transition-transform duration-150 active:scale-90"
            style={{ background: t.card, color: ACCENT }}
          >
            <FaIcon icon={faShuffle} className="size-[calc(var(--u)*16)]" />
          </button>
        </Tooltip>
      </div>
      <div className="mx-[calc(var(--u)*16)] flex shrink-0 rounded-[calc(var(--u)*16)] p-[calc(var(--u)*4)]" style={{ background: t.card }}>
        {TGI_AVATAR_CATEGORIES.map((c) => {
          const active = c.id === category.id;
          return (
            <Tooltip key={c.id} label={lang(c.label)} className="flex min-w-0 flex-1">
              <button
                type="button"
                aria-label={lang(c.label)}
                onClick={() => setCategoryId(c.id)}
                className={cn("flex h-[calc(var(--u)*36)] w-full cursor-pointer items-center justify-center rounded-[calc(var(--u)*12)] transition-colors duration-150")}
                style={{ background: active ? ACCENT : "transparent", color: active ? "#ffffff" : t.muted }}
              >
                <FaIcon icon={c.icon} className="size-[calc(var(--u)*15)]" />
              </button>
            </Tooltip>
          );
        })}
      </div>
      <p className="shrink-0 px-[calc(var(--u)*20)] pt-[calc(var(--u)*12)] pb-[calc(var(--u)*6)] text-[calc(var(--u)*17)] font-semibold" style={{ color: t.text }}>
        {lang(category.label)}
      </p>
      <div className="relative min-h-0 flex-1">
        <VirtualList
          key={category.id}
          items={rows}
          estimateSize={84}
          gap={10}
          paddingStart={8}
          paddingEnd={16}
          getItemKey={(row) => row.key}
          className="absolute inset-0 px-[calc(var(--u)*16)]"
          renderItem={(row) =>
            row.kind === "label" ? (
              <BlockLabel text={row.text} />
            ) : row.kind === "swatches" ? (
              <SwatchRow colors={row.colors} value={row.value} onPick={(color) => onChange({ ...draft, [row.field]: color })} />
            ) : (
              <TileRow tiles={row.tiles} noneLabel={lang("UI_TGI_AVATAR_NONE")} />
            )
          }
        />
      </div>
    </>
  );
}
