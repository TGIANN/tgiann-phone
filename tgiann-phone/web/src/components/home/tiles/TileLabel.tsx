import { cn } from "@/lib/utils";

interface TileLabelProps {
  text: string;
  /** Light wallpaper: dark text with a light halo. */
  dark: boolean;
  /** Top edge relative to the tile box, screen units. */
  top: number;
  /** Label slot width, centered on the tile box. */
  width: number;
}

/** Single-line home label under an icon or widget. */
export default function TileLabel({ text, dark, top, width }: TileLabelProps) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute left-1/2 truncate text-center text-[calc(var(--u)*12)] leading-[calc(var(--u)*14)] font-normal -translate-x-1/2",
        dark
          ? "text-[#1a1a1a] [text-shadow:0_calc(var(--u)*0.5)_calc(var(--u)*2)_rgba(255,255,255,0.6)]"
          : "text-[#ffffff] [text-shadow:0_calc(var(--u)*0.5)_calc(var(--u)*1.5)_rgba(0,0,0,0.35)]"
      )}
      style={{ top: `calc(var(--u) * ${top})`, width: `calc(var(--u) * ${width})` }}
    >
      {text}
    </span>
  );
}
