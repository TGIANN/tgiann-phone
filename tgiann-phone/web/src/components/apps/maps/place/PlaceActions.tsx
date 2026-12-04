import { useState } from "react";
import { Pencil, Share2, Star } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import type { MapSelection, SavedPlace } from "@/types/maps";
import Tooltip from "@/components/Tooltip";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import type { MapsTheme } from "@/components/apps/maps/mapsTheme";
import type { SavedPlaceActions } from "@/components/apps/maps/saved/useSavedPlaceTools";
import ShareSheet from "@/components/apps/maps/place/ShareSheet";

const PILL =
  "flex h-[calc(var(--u)*44)] w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full px-[calc(var(--u)*20)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium outline-none transition duration-150 hover:opacity-85 active:scale-97 disabled:cursor-default";

interface PlaceActionsProps {
  selection: MapSelection;
  label: string;
  /** The saved place this point stands for, if any. */
  saved: SavedPlace | null;
  actions: SavedPlaceActions;
  t: MapsTheme;
}

/** Save (opens the save form) or Edit (a saved place) and Share pills under the place card (Figma 36:1857). */
export default function PlaceActions({ selection, label, saved, actions, t }: PlaceActionsProps) {
  const lang = useLang();
  const [sharing, setSharing] = useState(false);

  useHomeEscape(() => {
    if (!sharing) return false;
    setSharing(false);
    return true;
  });

  const pill = { background: t.pill, boxShadow: t.panelShadow, color: t.text };

  return (
    <div className="flex gap-[calc(var(--u)*8)]">
      <Tooltip label={lang(saved ? "UI_MAPS_EDIT_HINT" : "UI_MAPS_SAVE_HINT")} className="flex min-w-0 flex-1">
        <button type="button" className={PILL} style={pill} onClick={() => (saved ? actions.edit(saved) : actions.create(selection, label))}>
          {saved ? <Pencil className="size-[calc(var(--u)*18)]" strokeWidth={1.9} /> : <Star className="size-[calc(var(--u)*20)]" strokeWidth={1.8} />}
          {lang(saved ? "UI_MAPS_EDIT" : "UI_MAPS_SAVE")}
        </button>
      </Tooltip>
      <button type="button" className={`${PILL} flex-1`} style={pill} onClick={() => setSharing(true)}>
        <Share2 className="size-[calc(var(--u)*20)]" strokeWidth={1.8} />
        {lang("UI_MAPS_SHARE")}
      </button>
      <ShareSheet open={sharing} point={selection} label={label} onClose={() => setSharing(false)} />
    </div>
  );
}
