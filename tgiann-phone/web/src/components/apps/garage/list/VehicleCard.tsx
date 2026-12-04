import { useRef, type CSSProperties } from "react";
import { Fuel, MapPin, Star, Users, Wrench } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import Tooltip from "@/components/Tooltip";
import VehicleImage from "@/components/apps/garage/tiles/VehicleImage";
import PlateBadge from "@/components/apps/garage/tiles/PlateBadge";
import StatusChip from "@/components/apps/garage/tiles/StatusChip";
import { STATE_LABELS } from "@/components/apps/garage/tiles/stateMeta";
import MiniMeter from "@/components/apps/garage/tiles/MiniMeter";
import { PRIMARY_META } from "@/components/apps/garage/primaryAction";
import { primaryKind, useVehicleActions } from "@/components/apps/garage/useVehicleActions";
import { displayName, imageUrlOf, stageGlow, subtitle } from "@/components/apps/garage/vehicleText";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle, VehicleLabel } from "@/components/apps/garage/garageTypes";

interface VehicleCardProps {
  v: PhoneVehicle;
  t: GarageTheme;
  labels: Record<number, VehicleLabel>;
  imageUrl: string;
  valetEnabled: boolean;
  /** Opens the detail; `image` is the card picture the hero flies out of. */
  onOpen: (plate: string, image: HTMLElement | null) => void;
}

export const CARD_H = 158;

/** Fleet card: name, model and plate beside the car on a paint-tinted stage; state, fuel, engine and the one action that fits the state below. */
export default function VehicleCard({ v, t, labels, imageUrl, valetEnabled, onOpen }: VehicleCardProps) {
  const lang = useLang();
  const imageRef = useRef<HTMLDivElement>(null);
  const actions = useVehicleActions(v);
  const kind = primaryKind(v, valetEnabled);
  const meta = PRIMARY_META[kind];
  const Primary = meta.icon;
  const place = v.state === "impounded" ? v.impound?.garage?.label : v.state === "garaged" ? v.garage?.label : undefined;
  const open = () => onOpen(v.plate, imageRef.current);

  return (
    <div className="px-[calc(var(--u)*16)] pb-[calc(var(--u)*12)]">
      <div
        role="button"
        tabIndex={0}
        aria-label={displayName(v, labels)}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        }}
        className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[calc(var(--u)*24)] p-[calc(var(--u)*16)] outline-none transition-transform duration-150 active:scale-98"
        style={{ height: `calc(var(--u) * ${CARD_H - 12})`, background: t.card, boxShadow: t.cardShadow, border: `1px solid ${t.cardBorder}`, "--accent": t.accent } as CSSProperties}
      >
        <span className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100" style={{ background: t.press }} />
        <span
          aria-hidden
          className="pointer-events-none absolute top-[calc(var(--u)*-30)] right-[calc(var(--u)*-40)] h-[calc(var(--u)*150)] w-[calc(var(--u)*240)]"
          style={{ background: `radial-gradient(closest-side, ${stageGlow(v, t, 0.8)}, rgba(0,0,0,0))` }}
        />
        <div className="relative flex min-h-0 flex-1 gap-[calc(var(--u)*8)]">
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex min-w-0 items-center gap-[calc(var(--u)*5)]">
              <span className="truncate text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-semibold tracking-[-0.01em]" style={{ color: t.text }}>
                {displayName(v, labels)}
              </span>
              {v.shared && (
                <Tooltip label={lang("UI_GARAGE_SHARED_BY", v.shared.owner)} className="inline-flex shrink-0">
                  <Users className="size-[calc(var(--u)*13)]" color={t.state.shared.fg} strokeWidth={2.4} />
                </Tooltip>
              )}
              {v.favorite && <Star className="size-[calc(var(--u)*13)] shrink-0" fill="#ffcc00" color="#ffcc00" strokeWidth={2} aria-label={lang("UI_GARAGE_FAVORITE")} />}
            </div>
            <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
              {subtitle(v, labels) || v.model}
            </span>
            <div className="mt-[calc(var(--u)*8)] flex min-w-0 items-center gap-[calc(var(--u)*8)]">
              <PlateBadge plate={v.plate} />
              {place && (
                <span className="flex min-w-0 items-center gap-[calc(var(--u)*3)] text-[calc(var(--u)*12)] leading-none" style={{ color: t.muted }}>
                  <MapPin className="size-[calc(var(--u)*11)] shrink-0" strokeWidth={2.2} />
                  <span className="truncate">{place}</span>
                </span>
              )}
            </div>
          </div>
          <div className="relative -mt-[calc(var(--u)*4)] -mr-[calc(var(--u)*8)] h-[calc(var(--u)*78)] w-[calc(var(--u)*158)] shrink-0">
            <span aria-hidden className="absolute inset-x-[calc(var(--u)*16)] bottom-[calc(var(--u)*-3)] h-[calc(var(--u)*12)]" style={{ background: `radial-gradient(closest-side, ${t.floor}, rgba(0,0,0,0))` }} />
            <VehicleImage imgRef={imageRef} src={imageUrlOf(imageUrl, v.model)} tone={t.faint} className="size-full" />
          </div>
        </div>
        <div className="relative mt-[calc(var(--u)*10)] flex items-center gap-[calc(var(--u)*10)]">
          <StatusChip kind={v.state} tone={t.state[v.state]} label={lang(STATE_LABELS[v.state])} className="max-w-[calc(var(--u)*112)]" />
          <span className="flex-1" />
          <MiniMeter icon={Fuel} value={v.fuel} label={lang("UI_GARAGE_FUEL")} t={t} />
          <MiniMeter icon={Wrench} value={v.engine} label={lang("UI_GARAGE_ENGINE")} t={t} />
          <IconButton
            label={lang(meta.short)}
            size={34}
            side="top"
            bg={t.accentSoft}
            color={t.accent}
            disabled={actions.busy !== null}
            onClick={(e) => {
              e.stopPropagation();
              actions.primary(kind);
            }}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <Primary className="size-[calc(var(--u)*16)]" strokeWidth={2.3} />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
