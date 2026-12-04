import type { TgiAvatar, TgiAvatarFeature } from "@lib-shared/tgiAvatar/tgiAvatarCode";
import { SWATCH_COLUMNS, TILE_COLUMNS, type TgiAvatarTile } from "@/components/apps/settings/tgiAvatar/TgiAvatarRows";
import { toggleFeature, withPart, type TgiAvatarCategory } from "@/components/apps/settings/tgiAvatar/tgiAvatarCategories";

export type EditorRow =
  | { kind: "label"; key: string; text: string }
  | { kind: "swatches"; key: string; colors: string[]; value: string | null; field: "skin" | "hairColor" | "bg" }
  | { kind: "tiles"; key: string; tiles: TgiAvatarTile[] };

const chunk = <T>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

const FEATURE_LABEL: Record<TgiAvatarFeature, string> = {
  blush: "UI_TGI_AVATAR_FEATURE_BLUSH",
  freckles: "UI_TGI_AVATAR_FEATURE_FRECKLES",
  birthmark: "UI_TGI_AVATAR_FEATURE_BIRTHMARK",
  mustache: "UI_TGI_AVATAR_FEATURE_MUSTACHE",
};

/** Virtual list rows of one category: labels, swatch lines and tile lines built from the current draft. */
export function editorRows(category: TgiAvatarCategory, draft: TgiAvatar, set: (next: TgiAvatar) => void, lang: (key: string) => string): EditorRow[] {
  const rows: EditorRow[] = [];
  category.blocks.forEach((block, b) => {
    if (block.kind !== "features" && block.label && category.blocks.length > 1) rows.push({ kind: "label", key: `l${b}`, text: lang(block.label) });
    if (block.kind === "colors") {
      chunk(block.colors, SWATCH_COLUMNS).forEach((colors, i) => rows.push({ kind: "swatches", key: `c${b}-${i}`, colors, value: draft[block.field], field: block.field }));
    } else if (block.kind === "parts") {
      const tiles = block.parts.map(
        (part): TgiAvatarTile => ({
          key: part ?? "none",
          tgiAvatar: part === null && block.field !== "hair" ? null : withPart(draft, block.field, part),
          selected: draft[block.field] === part,
          onPick: () => set(withPart(draft, block.field, part)),
        })
      );
      chunk(tiles, TILE_COLUMNS).forEach((line, i) => rows.push({ kind: "tiles", key: `p${b}-${i}`, tiles: line }));
    } else {
      const tiles = block.features.map(
        (feature): TgiAvatarTile => ({
          key: feature,
          tgiAvatar: { ...draft, feature },
          label: lang(FEATURE_LABEL[feature]),
          selected: draft.feature === feature,
          onPick: () => set(toggleFeature(draft, feature)),
        })
      );
      chunk(tiles, TILE_COLUMNS).forEach((line, i) => rows.push({ kind: "tiles", key: `f${b}-${i}`, tiles: line }));
    }
  });
  return rows;
}
