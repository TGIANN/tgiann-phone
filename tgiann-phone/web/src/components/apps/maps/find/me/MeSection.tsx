import { useStreamerHides } from "@/lib/streamer";
import { LocateFixed, Navigation, NavigationOff } from "lucide-react";
import type { LocationShare } from "@/types/maps";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { focusAbovePanel } from "@/components/apps/maps/find/focusAbovePanel";
import { PillButton } from "@/components/apps/maps/find/buttons";
import ShareRow, { SHARE_ROW_H } from "@/components/apps/maps/find/me/ShareRow";

interface MeSectionProps {
  shares: LocationShare[];
  now: number;
  busy: boolean;
  onShare: () => void;
  onStop: (share: LocationShare) => void;
  /** Asks first (the caller owns the confirm dialog). */
  onStopAll: () => void;
}

/** Find "Me": where I am, who sees me and for how long, stop one or everyone. */
export default function MeSection({ shares, now, busy, onShare, onStop, onStopAll }: MeSectionProps) {
  const t = useFindTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const position = useAppSelector((s) => s.maps.position);
  const hideLocation = useStreamerHides("location");
  const where = position ? (hideLocation ? lang("UI_STREAMER_HIDDEN_LOCATION") : [position.street, position.zone].filter(Boolean).join(", ") || lang("UI_MAPS_LOCATED")) : lang("UI_MAPS_LOCATING");

  return (
    <div className="absolute inset-0 flex flex-col">
      <button
        type="button"
        onClick={() => position && focusAbovePanel(dispatch, position)}
        className="mx-[calc(var(--u)*14)] flex shrink-0 cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] p-[calc(var(--u)*12)] text-left outline-none transition duration-150 hover:brightness-105 active:scale-98"
        style={{ background: t.card }}
      >
        <span className="flex size-[calc(var(--u)*40)] shrink-0 items-center justify-center rounded-full text-white" style={{ background: t.accent }}>
          <LocateFixed className="w-[calc(var(--u)*20)]" strokeWidth={2.2} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] font-semibold" style={{ color: t.muted }}>
            {lang("UI_MAPS_MY_LOCATION")}
          </span>
          <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" style={{ color: t.text }}>
            {where}
          </span>
        </span>
        {position?.postal && (
          <span className="shrink-0 rounded-full px-[calc(var(--u)*8)] py-[calc(var(--u)*2)] text-[calc(var(--u)*12)] font-semibold tabular-nums" style={{ background: t.accentSoft, color: t.accent }}>
            {position.postal}
          </span>
        )}
      </button>

      <p className="shrink-0 px-[calc(var(--u)*20)] pt-[calc(var(--u)*14)] pb-[calc(var(--u)*4)] text-[calc(var(--u)*13)] font-semibold" style={{ color: t.muted }}>
        {shares.length > 0 ? lang("UI_MAPS_SHARING_WITH_N", shares.length) : lang("UI_MAPS_NOT_SHARING")}
      </p>
      <VirtualList
        items={shares}
        estimateSize={SHARE_ROW_H}
        getItemKey={(s) => s.id}
        renderItem={(share) => <ShareRow share={share} now={now} onStop={onStop} />}
        empty={
          <p className="px-[calc(var(--u)*20)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
            {lang("UI_MAPS_NOT_SHARING_DESC")}
          </p>
        }
        className="min-h-0 flex-1 px-[calc(var(--u)*6)]"
      />
      <div className="flex shrink-0 gap-[calc(var(--u)*8)] px-[calc(var(--u)*14)] pt-[calc(var(--u)*8)] pb-[calc(var(--u)*14)]" style={{ borderTop: `1px solid ${t.divider}` }}>
        <PillButton icon={Navigation} onClick={onShare}>
          {lang("UI_MAPS_SHARE_MY_LOCATION")}
        </PillButton>
        {shares.length > 0 && (
          <PillButton icon={NavigationOff} variant="danger" disabled={busy} onClick={onStopAll} className="w-auto shrink-0 px-[calc(var(--u)*16)]">
            {lang("UI_MAPS_STOP_ALL")}
          </PillButton>
        )}
      </div>
    </div>
  );
}
