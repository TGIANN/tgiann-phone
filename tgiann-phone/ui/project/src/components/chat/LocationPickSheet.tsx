import { useEffect, useState } from "react";
import { Flag, LocateFixed, type LucideIcon } from "lucide-react";
import type { MapPoint, MapPosition } from "@/types/maps";
import type { ChatAttachment } from "@/types/phone";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { mapsClient, pointInfo } from "@/lib/maps/mapsClient";
import { loadSavedPlaces, useSavedPlaces } from "@/components/apps/maps/saved/savedStore";
import { savedIcon } from "@/components/apps/maps/saved/placeIcons";
import { locationAttachment } from "@/components/chat/chatLocation";
import PickSheet from "@/components/chat/PickSheet";

interface LocationPickSheetProps {
  open: boolean;
  onClose: () => void;
  onPick: (attachment: ChatAttachment) => void;
}

type Row = { key: string; icon: LucideIcon; color: string; title: string; subtitle: string; point: MapPoint; label?: string } | { key: string; caption: string };

const joinPlace = (street?: string, zone?: string) => [street, zone].filter(Boolean).join(", ");

/** Where to share from: current location, the GPS waypoint, or a saved place. */
export default function LocationPickSheet({ open, onClose, onPick }: LocationPickSheetProps) {
  const lang = useLang();
  const t = useSettingsTheme();
  const saved = useSavedPlaces();
  const [here, setHere] = useState<MapPosition | null>(null);
  const [waypoint, setWaypoint] = useState<(MapPoint & { label?: string }) | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    loadSavedPlaces();
    void mapsClient
      .boot()
      .then(async (boot) => {
        if (cancelled) return;
        setHere(boot?.position ?? null);
        const wp = boot?.waypoint ?? null;
        const info = wp ? await pointInfo(wp) : null;
        if (!cancelled) setWaypoint(wp ? { ...wp, label: joinPlace(info?.street, info?.zone) || undefined } : null);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const rows: Row[] = [];
  if (here) rows.push({ key: "here", icon: LocateFixed, color: "#0089ff", title: lang("UI_MSG_LOC_CURRENT"), subtitle: joinPlace(here.street, here.zone) || lang("UI_MSG_LOCATION"), point: here, label: here.street });
  if (waypoint) rows.push({ key: "waypoint", icon: Flag, color: "#ff9500", title: lang("UI_MSG_LOC_WAYPOINT"), subtitle: waypoint.label || lang("UI_MSG_LOCATION"), point: waypoint, label: waypoint.label });
  if (saved.places.length > 0) {
    rows.push({ key: "caption", caption: lang("UI_MSG_LOC_SAVED") });
    for (const p of saved.places) {
      const icon = savedIcon(p.icon);
      rows.push({ key: `saved:${p.id}`, icon: icon.icon, color: icon.color, title: p.name, subtitle: p.note || lang("UI_MSG_LOC_SAVED_PLACE"), point: p, label: p.name });
    }
  }

  return (
    <PickSheet
      open={open}
      title={lang("UI_MSG_SHARE_LOCATION")}
      items={rows}
      getItemKey={(row) => row.key}
      estimateSize={60}
      emptyText={lang("UI_MSG_LOC_NONE")}
      onClose={onClose}
      loading={loading && rows.length === 0}
      renderItem={(row) =>
        "caption" in row ? (
          <p className="pt-[calc(var(--u)*12)] pb-[calc(var(--u)*4)] text-[calc(var(--u)*13)] font-semibold" style={{ color: t.muted }}>
            {row.caption}
          </p>
        ) : (
          <button
            onClick={() => onPick(locationAttachment(row.point.x, row.point.y, row.label))}
            className="flex h-[calc(var(--u)*60)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] transition duration-150 hover:opacity-80 active:opacity-60"
          >
            <span className="flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center rounded-full text-white" style={{ background: row.color }}>
              <row.icon className="w-[calc(var(--u)*20)]" strokeWidth={2.2} />
            </span>
            <span className="flex min-w-0 flex-col items-start">
              <span className="max-w-full truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
                {row.title}
              </span>
              <span className="max-w-full truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
                {row.subtitle}
              </span>
            </span>
          </button>
        )
      }
    />
  );
}
