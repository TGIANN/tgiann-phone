import { Check } from "lucide-react";
import type { WallpaperDef } from "@/lib/wallpapers";
import { cn } from "@/lib/utils";
import { SETUP_ACCENT } from "@/components/setup/SetupButton";

const THUMB_W = 240;
const THUMB_H = 520;

/** Remote wallpapers are fetched at thumbnail size; local ones are already small. */
function thumbSrc(src: string): string {
  if (!src.includes("images.unsplash.com")) return src;
  const url = new URL(src);
  url.searchParams.set("w", String(THUMB_W));
  url.searchParams.set("h", String(THUMB_H));
  url.searchParams.set("fit", "crop");
  return url.toString();
}

interface WallpaperThumbProps {
  def: WallpaperDef;
  label: string;
  selected: boolean;
  bg: string;
  /** Tile fill while the image loads. */
  placeholder: string;
  onPick: () => void;
}

export default function WallpaperThumb({ def, label, selected, bg, placeholder, onPick }: WallpaperThumbProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      onClick={onPick}
      className={cn(
        "relative aspect-[9/16] w-full cursor-pointer rounded-[calc(var(--u)*14)] outline-none transition-[transform,box-shadow,translate,scale,rotate] duration-150 active:scale-96",
        "",
        selected && "shadow-[0_0_0_calc(var(--u)*2)_var(--ring-gap),0_0_0_calc(var(--u)*4)_var(--ring)]"
      )}
      style={{ "--ring-gap": bg, "--ring": SETUP_ACCENT } as React.CSSProperties}
    >
      <span className="absolute inset-0 overflow-hidden rounded-[inherit] transition-opacity duration-150 hover:opacity-85" style={{ background: placeholder }}>
        {def.type === "image" ? (
          <img src={thumbSrc(def.src)} alt="" loading="lazy" decoding="async" draggable={false} className="size-full object-cover select-none" />
        ) : (
          <span className="block size-full" style={{ background: def.bg }} />
        )}
      </span>
      {selected && (
        <span className="absolute right-[calc(var(--u)*8)] bottom-[calc(var(--u)*8)] flex size-[calc(var(--u)*24)] items-center justify-center rounded-full border-[calc(var(--u)*2)] border-solid border-white text-white" style={{ background: SETUP_ACCENT }}>
          <Check className="size-[calc(var(--u)*13)]" strokeWidth={3.2} />
        </span>
      )}
    </button>
  );
}
