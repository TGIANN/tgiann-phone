import { useState } from "react";
import { Flag, LocateFixed, MapPinCheck, X } from "lucide-react";
import IconButton from "@/components/common/IconButton";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import type { CalendarCoords } from "@/types/calendar";
import { fetchCalendarCoords } from "./editorApi";
import { FieldError } from "./EditorFields";
import { useEditorTokens } from "./editorTokens";

type Mode = "current" | "waypoint";

const PILL = "flex h-[calc(var(--u)*34)] cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-full px-[calc(var(--u)*12)] text-[calc(var(--u)*13)] font-medium outline-none transition duration-150 hover:opacity-80 active:scale-96 disabled:cursor-default disabled:opacity-50";

function useCoordsFetch(onCoords: (coords: CalendarCoords) => void) {
  const [busy, setBusy] = useState<Mode | null>(null);
  const [missing, setMissing] = useState<Mode | null>(null);
  const pick = async (mode: Mode) => {
    if (busy) return;
    setBusy(mode);
    setMissing(null);
    const coords = await fetchCalendarCoords(mode);
    setBusy(null);
    if (coords) onCoords(coords);
    else setMissing(mode);
  };
  return { busy, missing, pick };
}

const coordText = (c: CalendarCoords) => `${c.x.toFixed(1)}, ${c.y.toFixed(1)}`;

/** Personal: optional "Use my location" pin under the location text. */
export function PinChip({ coords, onChange }: { coords: CalendarCoords | null; onChange: (coords: CalendarCoords | null) => void }) {
  const lang = useLang();
  const tk = useEditorTokens();
  const { busy, pick } = useCoordsFetch(onChange);

  if (coords) {
    return (
      <div className="flex items-center gap-[calc(var(--u)*6)] pb-[calc(var(--u)*12)]">
        <span className={cn(PILL, "cursor-default hover:opacity-100 active:transform-none")} style={{ background: tk.chip, color: tk.accent }}>
          <MapPinCheck className="size-[calc(var(--u)*15)]" strokeWidth={2} />
          {lang("UI_CAL_ED_LOCATION_PINNED")}
          <span className="tabular-nums" style={{ color: tk.muted }}>
            {coordText(coords)}
          </span>
        </span>
        <IconButton label={lang("UI_CAL_ED_REMOVE_PIN")} size={30} bg={tk.chip} color={tk.text} onClick={() => onChange(null)}>
          <X className="size-[calc(var(--u)*14)]" strokeWidth={2.2} />
        </IconButton>
      </div>
    );
  }

  return (
    <div className="flex pb-[calc(var(--u)*12)]">
      <button type="button" onClick={() => pick("current")} disabled={busy !== null} className={PILL} style={{ background: tk.chip, color: tk.accent }}>
        <LocateFixed className="size-[calc(var(--u)*15)]" strokeWidth={2} />
        {lang("UI_CAL_ED_USE_MY_LOCATION")}
      </button>
    </div>
  );
}

/** Public: coordinates are required, taken from the player position or the map waypoint. */
export function CoordsPicker({ coords, onChange, error }: { coords: CalendarCoords | null; onChange: (coords: CalendarCoords) => void; error?: string }) {
  const lang = useLang();
  const tk = useEditorTokens();
  const { busy, missing, pick } = useCoordsFetch(onChange);
  const modes: { mode: Mode; label: string; Icon: typeof Flag }[] = [
    { mode: "current", label: lang("UI_CAL_ED_CURRENT_POSITION"), Icon: LocateFixed },
    { mode: "waypoint", label: lang("UI_CAL_ED_WAYPOINT"), Icon: Flag },
  ];

  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)] pt-[calc(var(--u)*16)] pb-[calc(var(--u)*14)]">
      <div className="flex items-baseline justify-between gap-[calc(var(--u)*8)]">
        <span className="text-[calc(var(--u)*16)] leading-[1.35] font-medium" style={{ color: tk.text }}>
          {lang("UI_CAL_ED_LOCATION")}
        </span>
        <span className="truncate text-[calc(var(--u)*14)] tabular-nums" style={{ color: coords ? tk.accent : tk.muted }}>
          {coords ? coordText(coords) : lang("UI_CAL_ED_NO_LOCATION")}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-[calc(var(--u)*8)]">
        {modes.map(({ mode, label, Icon }) => (
          <button key={mode} type="button" data-field onClick={() => pick(mode)} disabled={busy !== null} className={cn(PILL, "h-[calc(var(--u)*40)] justify-center text-[calc(var(--u)*14)]")} style={{ background: tk.chip, color: tk.text }}>
            <Icon className={cn("size-[calc(var(--u)*16)]", busy === mode && "animate-pulse")} strokeWidth={2} style={{ color: tk.accent }} />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>
      {missing === "waypoint" && <FieldError text={lang("UI_CAL_ED_NO_WAYPOINT")} />}
      <FieldError text={error} />
    </div>
  );
}
