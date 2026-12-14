import { faBan, faCheck } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import Tooltip from "@/components/Tooltip";
import { cn } from "@/lib/utils";
import { renderTgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarRender";
import type { TgiAvatar } from "@lib-shared/tgiAvatar/tgiAvatarCode";
import { useSettingsTheme } from "@/components/apps/settings/theme";

const ACCENT = "#0089ff";

export const TILE_COLUMNS = 4;
export const SWATCH_COLUMNS = 6;

/** Small caps title above a block of tiles or swatches. */
export function BlockLabel({ text }: { text: string }) {
  const t = useSettingsTheme();
  return (
    <p className="px-[calc(var(--u)*4)] pt-[calc(var(--u)*6)] pb-[calc(var(--u)*2)] text-[calc(var(--u)*12)] leading-none font-semibold tracking-[0.04em] uppercase" style={{ color: t.muted }}>
      {text}
    </p>
  );
}

/** One line of color dots; the picked one gets a ring. */
export function SwatchRow({ colors, value, onPick }: { colors: string[]; value: string | null; onPick: (color: string) => void }) {
  const t = useSettingsTheme();
  return (
    <div className="grid gap-[calc(var(--u)*10)]" style={{ gridTemplateColumns: `repeat(${SWATCH_COLUMNS}, minmax(0, 1fr))` }}>
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={`#${color}`}
          onClick={() => onPick(color)}
          className="flex aspect-square cursor-pointer items-center justify-center rounded-full transition-transform duration-150 active:scale-90"
          style={{ background: `#${color}`, boxShadow: value === color ? `0 0 0 calc(var(--u)*2.5) ${t.bg}, 0 0 0 calc(var(--u)*5) ${ACCENT}` : `inset 0 0 0 1px ${t.divider}` }}
        >
          {value === color && (
            <span className="flex text-white [filter:drop-shadow(0_0_calc(var(--u)*2)_rgba(0,0,0,0.5))]">
              <FaIcon icon={faCheck} className="size-[calc(var(--u)*14)]" />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export interface TgiAvatarTile {
  key: string;
  tgiAvatar: TgiAvatar | null;
  label?: string;
  selected: boolean;
  onPick: () => void;
}

/** One line of TGI Avatar previews; `tgiAvatar: null` is the "none" tile. */
export function TileRow({ tiles, noneLabel }: { tiles: TgiAvatarTile[]; noneLabel: string }) {
  const t = useSettingsTheme();
  return (
    <div className="grid gap-[calc(var(--u)*10)]" style={{ gridTemplateColumns: `repeat(${TILE_COLUMNS}, minmax(0, 1fr))` }}>
      {tiles.map((tile) => {
        const button = (
          <button
            type="button"
            onClick={tile.onPick}
            aria-label={tile.label ?? noneLabel}
            className={cn("flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-[calc(var(--u)*18)] transition-transform duration-150 active:scale-94")}
            style={{ background: t.card, boxShadow: tile.selected ? `inset 0 0 0 calc(var(--u)*2.5) ${ACCENT}` : undefined }}
          >
            {tile.tgiAvatar ? (
              <img src={renderTgiAvatar(tile.tgiAvatar, false)} alt="" draggable={false} className="size-[88%] select-none" />
            ) : (
              <FaIcon icon={faBan} className="size-[calc(var(--u)*22)]" style={{ color: t.muted }} />
            )}
          </button>
        );
        return tile.label ? (
          <Tooltip key={tile.key} label={tile.label} className="flex">
            {button}
          </Tooltip>
        ) : (
          <div key={tile.key}>{button}</div>
        );
      })}
    </div>
  );
}
