import type { CSSProperties, MouseEvent, ReactNode } from "react";
import type { PlaceIcon } from "@/components/apps/maps/saved/placeIcons";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import RemoteImage from "@/components/RemoteImage";

export const PLACE_ROW_H = 60;

interface PlaceRowProps {
  icon?: PlaceIcon;
  /** Replaces the glyph (place badges). */
  leading?: ReactNode;
  /** Image url instead of the glyph (config / pin places may carry one). */
  imageUrl?: string;
  title: string;
  subtitle: string;
  onOpen: () => void;
  trailing?: ReactNode;
  onContextMenu?: (e: MouseEvent) => void;
}

/** One place in the Saved tab lists: tinted glyph, name, muted detail line. */
export default function PlaceRow({ icon, leading, imageUrl, title, subtitle, onOpen, trailing, onContextMenu }: PlaceRowProps) {
  const t = useFindTheme();
  const Icon = icon?.icon;
  const glyph = leading ?? (
    <span className="flex size-[calc(var(--u)*40)] shrink-0 items-center justify-center rounded-full text-white" style={{ background: icon?.color }}>
      {Icon && <Icon className="w-[calc(var(--u)*19)]" strokeWidth={2.2} />}
    </span>
  );

  return (
    <div
      onContextMenu={onContextMenu}
      className="group flex items-center gap-[calc(var(--u)*4)] rounded-[calc(var(--u)*16)] pr-[calc(var(--u)*6)] transition duration-150 hover:bg-[var(--row-hover)]"
      style={{ height: `calc(var(--u) * ${PLACE_ROW_H})`, "--row-hover": t.card } as CSSProperties}
    >
      <button
        type="button"
        onClick={onOpen}
        className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] pl-[calc(var(--u)*10)] text-left outline-none active:scale-98"
      >
        {imageUrl ? <RemoteImage src={imageUrl} fallback={glyph} className="size-[calc(var(--u)*40)] shrink-0 rounded-full object-cover" /> : glyph}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" style={{ color: t.text }}>
            {title}
          </span>
          <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
            {subtitle}
          </span>
        </span>
      </button>
      {trailing}
    </div>
  );
}
