import { useAppDispatch } from "@/app/hooks";
import { setFullscreenItems, type GalleryItem } from "@/store/gallerySlice";
import RemoteImage from "@/components/RemoteImage";
import { cn } from "@/lib/utils";

interface MediaGridProps {
  media: string[];
  /** Corner radius in u. */
  radius?: number;
  className?: string;
}

/** Cell spans per layout: 1 wide, 2 columns, 1 tall + 2 stacked, 2x2. */
const SPANS: Record<number, string[]> = {
  1: ["col-span-2 row-span-2"],
  2: ["row-span-2", "row-span-2"],
  3: ["row-span-2", "", ""],
  4: ["", "", "", ""],
};

/** Post pictures in a 16:9 frame; a tap opens the phone's fullscreen viewer on that picture. */
export default function MediaGrid({ media, radius = 13, className }: MediaGridProps) {
  const dispatch = useAppDispatch();
  const urls = media.slice(0, 4);
  if (urls.length === 0) return null;
  const spans = SPANS[urls.length];

  const open = (index: number) => {
    const items: GalleryItem[] = urls.map((url, i) => ({ id: -(i + 1), url, type: "image", createdAt: 0 }));
    dispatch(setFullscreenItems({ items, index }));
  };

  return (
    <div className={cn("grid aspect-video w-full grid-cols-2 grid-rows-2 gap-[calc(var(--u)*2)] overflow-hidden", className)} style={{ borderRadius: `calc(var(--u) * ${radius})` }}>
      {urls.map((url, i) => (
        <button
          key={`${url}-${i}`}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            open(i);
          }}
          className={cn("relative min-h-0 cursor-pointer overflow-hidden transition-opacity duration-150 hover:opacity-90 active:opacity-75", spans[i])}
        >
          <RemoteImage personal src={url} className="absolute inset-0 size-full object-cover" />
        </button>
      ))}
    </div>
  );
}
