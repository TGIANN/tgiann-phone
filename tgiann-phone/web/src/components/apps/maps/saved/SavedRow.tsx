import { memo } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { SavedPlace } from "@/types/maps";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import PlaceRow from "@/components/apps/maps/saved/PlaceRow";
import { savedIcon } from "@/components/apps/maps/saved/placeIcons";
import type { SavedPlaceActions } from "@/components/apps/maps/saved/useSavedPlaceTools";

interface SavedRowProps {
  place: SavedPlace;
  detail: string;
  actions: SavedPlaceActions;
  onOpen: (place: SavedPlace) => void;
}

/** Saved place row: Edit and Delete buttons on the right. */
function SavedRow({ place, detail, actions, onOpen }: SavedRowProps) {
  const t = useFindTheme();
  const lang = useLang();
  return (
    <PlaceRow
      icon={savedIcon(place.icon)}
      title={place.name}
      subtitle={detail}
      onOpen={() => onOpen(place)}
      trailing={
        <div className="relative flex shrink-0 items-center gap-[calc(var(--u)*6)]">
          <IconButton label={lang("UI_MAPS_EDIT_PLACE")} side="left" size={32} bg={t.chip} color={t.muted} onClick={() => actions.edit(place)}>
            <Pencil className="w-[calc(var(--u)*14)]" strokeWidth={2.3} />
          </IconButton>
          <IconButton label={lang("UI_MAPS_DELETE")} side="left" size={32} bg={t.chip} color={t.danger} onClick={() => actions.remove(place)} className="opacity-60 group-hover:opacity-100 focus-visible:opacity-100">
            <Trash2 className="w-[calc(var(--u)*14)]" strokeWidth={2.3} />
          </IconButton>
        </div>
      }
    />
  );
}

export default memo(SavedRow);
