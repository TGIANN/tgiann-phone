import { useMemo, useState } from "react";
import type { MapPoint, SavedPlace } from "@/types/maps";
import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { mapsSavedDelete } from "@/components/apps/maps/mapsApi";
import SavedPlaceSheet, { type SavedDraft } from "@/components/apps/maps/saved/SavedPlaceSheet";

export interface SavedPlaceActions {
  /** Opens the save form for a point (name prefilled). */
  create: (point: MapPoint, name: string) => void;
  edit: (place: SavedPlace) => void;
  /** Asks first, then deletes. */
  remove: (place: SavedPlace) => void;
}

/**
 * Save / edit / delete flow for saved places, shared by the Saved list and the place card: the save form (new or
 * edit), the delete confirmation and the error alert. Render `overlays` inside a full-screen positioned layer (the dialogs fill it).
 * Escape closes the top-most of them.
 */
export function useSavedPlaceTools(onDeleted?: (place: SavedPlace) => void) {
  const lang = useLang();
  const [editing, setEditing] = useState<SavedDraft | null>(null);
  const [deleting, setDeleting] = useState<SavedPlace | null>(null);
  const [error, setError] = useState<string | null>(null);

  useHomeEscape(() => {
    if (error) setError(null);
    else if (deleting) setDeleting(null);
    else if (editing) setEditing(null);
    else return false;
    return true;
  });

  const confirmDelete = async (place: SavedPlace) => {
    setDeleting(null);
    const res = await mapsSavedDelete(place.id).catch(() => undefined);
    if (res?.ok) onDeleted?.(place);
    else setError(res?.error ?? "UI_MAPS_ERR_FAILED");
  };

  const actions = useMemo<SavedPlaceActions>(
    () => ({
      create: (point, name) => setEditing({ kind: "new", x: point.x, y: point.y, name }),
      edit: (place) => setEditing({ kind: "edit", place }),
      remove: setDeleting,
    }),
    []
  );

  const overlays = (
    <div
      className="pointer-events-auto"
      onKeyDownCapture={(e) => {
        // Escape typed in the edit form closes the form, not the phone
        if (e.key !== "Escape" || !editing) return;
        e.preventDefault();
        e.stopPropagation();
        setEditing(null);
      }}
    >
      <SavedPlaceSheet
        draft={editing}
        onClose={() => setEditing(null)}
        onError={setError}
        onDelete={(place) => {
          setEditing(null);
          setDeleting(place);
        }}
      />
      <Dialog
        open={deleting !== null}
        title={lang("UI_MAPS_DELETE_PLACE")}
        message={deleting ? lang("UI_MAPS_DELETE_PLACE_DESC", deleting.name) : undefined}
        onClose={() => setDeleting(null)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setDeleting(null) },
          { label: lang("UI_MAPS_DELETE"), danger: true, bold: true, onPress: () => deleting && void confirmDelete(deleting) },
        ]}
      />
      <Dialog open={error !== null} title={lang("UI_MAPS_ERR_TITLE")} message={error ? lang(error) : undefined} onClose={() => setError(null)} actions={[{ label: lang("UI_OK"), onPress: () => setError(null), bold: true }]} />
    </div>
  );

  return { actions, overlays, busy: editing !== null || deleting !== null || error !== null };
}
