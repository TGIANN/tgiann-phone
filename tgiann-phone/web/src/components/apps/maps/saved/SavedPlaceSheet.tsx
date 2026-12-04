import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import type { SavedPlace } from "@/types/maps";
import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import Tooltip from "@/components/Tooltip";
import { cn } from "@/lib/utils";
import { mapsSavedAdd, mapsSavedUpdate } from "@/components/apps/maps/mapsApi";
import { useMapStyle } from "@/components/apps/maps/mapsTheme";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { PillButton } from "@/components/apps/maps/find/buttons";
import StaticMap from "@/components/apps/maps/saved/StaticMap";
import { DEFAULT_SAVED_ICON, SAVED_ICONS, SAVED_ICON_KEYS } from "@/components/apps/maps/saved/placeIcons";

const NAME_MAX = 40;
const NOTE_MAX = 120;
const PREVIEW_W = 354;
const PREVIEW_H = 112;
/** The name field takes the focus once the sheet has slid up. */
const FOCUS_DELAY_MS = 420;

/** What the sheet works on: a new point to save, or a saved place to change. */
export type SavedDraft = { kind: "new"; x: number; y: number; name: string } | { kind: "edit"; place: SavedPlace };

interface SavedPlaceSheetProps {
  draft: SavedDraft | null;
  onClose: () => void;
  onDelete: (place: SavedPlace) => void;
  onError: (key: string) => void;
}

/** One form for saving a point and for changing a saved place: map preview with the picked icon, icon, name, note. */
export default function SavedPlaceSheet({ draft, onClose, onDelete, onError }: SavedPlaceSheetProps) {
  const t = useFindTheme();
  const lang = useLang();
  const title = lang(draft?.kind === "edit" ? "UI_MAPS_EDIT_PLACE" : "UI_MAPS_SAVE_PLACE");
  const key = draft ? (draft.kind === "edit" ? `edit:${draft.place.id}` : `new:${draft.x}:${draft.y}`) : "none";
  return (
    <Sheet open={draft !== null} onClose={onClose} title={title} background={t.sheet} className="px-[calc(var(--u)*18)] pt-[calc(var(--u)*64)] pb-[calc(var(--u)*30)]">
      {draft && <Form key={key} draft={draft} onDone={onClose} onDelete={onDelete} onError={onError} />}
    </Sheet>
  );
}

function Form({ draft, onDone, onDelete, onError }: { draft: SavedDraft; onDone: () => void; onDelete: (place: SavedPlace) => void; onError: (key: string) => void }) {
  const t = useFindTheme();
  const lang = useLang();
  const style = useMapStyle();
  const place = draft.kind === "edit" ? draft.place : null;
  const point = draft.kind === "edit" ? draft.place : draft;
  const [name, setName] = useState(draft.kind === "edit" ? draft.place.name : draft.name.slice(0, NAME_MAX));
  const [note, setNote] = useState(place?.note ?? "");
  const [icon, setIcon] = useState(place?.icon && SAVED_ICONS[place.icon] ? place.icon : DEFAULT_SAVED_ICON);
  const [busy, setBusy] = useState(false);
  const valid = name.trim().length > 0;
  const picked = SAVED_ICONS[icon];
  const nameRef = useRef<HTMLInputElement>(null);

  // A new place starts typing at the name. No autoFocus: focusing during the slide scrolls the phone's clipped
  // layers to bring the field into view and the whole screen jumps
  useEffect(() => {
    if (place) return;
    const id = window.setTimeout(() => nameRef.current?.focus({ preventScroll: true }), FOCUS_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [place]);

  const save = async () => {
    if (busy || !valid) return;
    setBusy(true);
    const fields = { name: name.trim(), note: note.trim(), icon };
    const res = place ? await mapsSavedUpdate({ id: place.id, ...fields }).catch(() => undefined) : await mapsSavedAdd({ ...fields, x: point.x, y: point.y }).catch(() => undefined);
    setBusy(false);
    if (res?.ok) onDone();
    else onError(res?.error ?? (place ? "UI_MAPS_ERR_FAILED" : "UI_MAPS_SAVE_FAILED"));
  };

  const field = "w-full rounded-[calc(var(--u)*14)] px-[calc(var(--u)*14)] text-[calc(var(--u)*15)] outline-none placeholder:opacity-50";

  return (
    <div className="flex flex-col">
      <StaticMap
        x={point.x}
        y={point.y}
        width={PREVIEW_W}
        height={PREVIEW_H}
        style={style}
        className="rounded-[calc(var(--u)*16)]"
        marker={
          <span className="flex size-[calc(var(--u)*36)] items-center justify-center rounded-full text-white shadow-[0_0_0_calc(var(--u)*2.5)_#ffffff,0_calc(var(--u)*3)_calc(var(--u)*10)_rgba(0,0,0,0.35)]" style={{ background: picked.color }}>
            <picked.icon className="w-[calc(var(--u)*18)]" strokeWidth={2.3} />
          </span>
        }
      />
      <div className="mt-[calc(var(--u)*16)] grid grid-cols-9 gap-[calc(var(--u)*4)]">
        {SAVED_ICON_KEYS.map((key) => {
          const { icon: Icon, color, label } = SAVED_ICONS[key];
          const active = key === icon;
          return (
            <Tooltip key={key} label={lang(label)} className="flex justify-center">
              <button
                type="button"
                aria-label={lang(label)}
                aria-pressed={active}
                onClick={() => setIcon(key)}
                className={cn("flex size-[calc(var(--u)*34)] cursor-pointer items-center justify-center rounded-full text-white outline-none transition duration-150 hover:brightness-110 active:scale-92", !active && "opacity-45 hover:opacity-80")}
                style={{ background: color, boxShadow: active ? `0 0 0 calc(var(--u)*2) ${t.sheet}, 0 0 0 calc(var(--u)*4) ${color}` : undefined }}
              >
                <Icon className="w-[calc(var(--u)*16)]" strokeWidth={2.3} />
              </button>
            </Tooltip>
          );
        })}
      </div>
      <label className="mt-[calc(var(--u)*18)] mb-[calc(var(--u)*6)] px-[calc(var(--u)*4)] text-[calc(var(--u)*13)] font-semibold" style={{ color: t.muted }}>
        {lang("UI_MAPS_PLACE_NAME")}
      </label>
      <input ref={nameRef} value={name} maxLength={NAME_MAX} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void save()} className={`${field} h-[calc(var(--u)*44)]`} style={{ background: t.card, color: t.text }} />
      <label className="mt-[calc(var(--u)*12)] mb-[calc(var(--u)*6)] px-[calc(var(--u)*4)] text-[calc(var(--u)*13)] font-semibold" style={{ color: t.muted }}>
        {lang("UI_MAPS_PLACE_NOTE")}
      </label>
      <textarea
        value={note}
        maxLength={NOTE_MAX}
        rows={2}
        placeholder={lang("UI_MAPS_PLACE_NOTE_HINT")}
        onChange={(e) => setNote(e.target.value.replace(/\n/g, " "))}
        className={`${field} resize-none py-[calc(var(--u)*10)] leading-[calc(var(--u)*20)]`}
        style={{ background: t.card, color: t.text }}
      />
      <div className="mt-[calc(var(--u)*20)] flex gap-[calc(var(--u)*8)]">
        {place && (
          <PillButton variant="danger" icon={Trash2} onClick={() => onDelete(place)} className="w-auto shrink-0 px-[calc(var(--u)*18)]">
            {lang("UI_MAPS_DELETE")}
          </PillButton>
        )}
        <PillButton onClick={() => void save()} disabled={busy || !valid}>
          {lang("UI_MAPS_SAVE")}
        </PillButton>
      </div>
    </div>
  );
}
