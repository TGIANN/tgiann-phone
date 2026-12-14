import { motion } from "motion/react";
import { Play } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import type { GalleryItem } from "@/store/gallerySlice";
import checkIcon from "@/assets/gallery/check.svg";
import RemoteImage from "@/components/RemoteImage";

export interface TileHandlers {
  selecting: boolean;
  selected: number[];
  onPress: (item: GalleryItem) => void;
  onPressDown: (item: GalleryItem) => void;
  onPressCancel: () => void;
}

export function MediaTile({ item, handlers }: { item: GalleryItem; handlers: TileHandlers }) {
  const { selecting, selected, onPress, onPressDown, onPressCancel } = handlers;
  const anim = useAnim();
  return (
    <button
      onPointerDown={() => onPressDown(item)}
      onPointerUp={onPressCancel}
      onPointerLeave={onPressCancel}
      onClick={() => onPress(item)}
      className="relative h-[calc(var(--u)*212)] cursor-pointer overflow-hidden rounded-[calc(var(--u)*12)] bg-black/20"
    >
      {item.type === "image" ? (
        <RemoteImage personal src={item.url} className="size-full object-cover" loading="lazy" />
      ) : (
        <>
          <video src={item.url} muted className="size-full object-cover" />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-[calc(var(--u)*36)] items-center justify-center rounded-full bg-black/45">
              <Play className="ml-[calc(var(--u)*2)] w-[calc(var(--u)*16)] fill-white text-white" />
            </span>
          </span>
        </>
      )}
      {selecting && (
        <motion.span
          {...anim.checkPop}
          className={cn(
            "absolute bottom-[calc(var(--u)*8)] right-[calc(var(--u)*8)] size-[calc(var(--u)*24)] rounded-full",
            !selected.includes(item.id) && "border-[calc(var(--u)*1.5)] border-white/80 bg-black/20"
          )}
        >
          {selected.includes(item.id) && <img src={checkIcon} alt="" className="size-full" draggable={false} />}
        </motion.span>
      )}
    </button>
  );
}

/** Two-column media grid shared by the archive, memories and album views. */
export default function MediaGrid({ items, handlers }: { items: GalleryItem[]; handlers: TileHandlers }) {
  return (
    <div className="grid grid-cols-2 gap-[calc(var(--u)*8)]">
      {items.map((item) => (
        <MediaTile key={item.id} item={item} handlers={handlers} />
      ))}
    </div>
  );
}
