import { Trash2 } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { setFullscreenItems } from "@/store/gallerySlice";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import RemoteImage from "@/components/RemoteImage";
import Tooltip from "@/components/Tooltip";

interface PhotoGridProps {
  urls: string[];
  /** Viewer ids are -(idBase + index): negative ids never collide with gallery media. */
  idBase: number;
  createdAt: number;
  onRemove?: (index: number) => void;
  className?: string;
}

/** Square invoice photo thumbnails, three per row; a tap opens the fullscreen viewer on the set. */
export default function PhotoGrid({ urls, idBase, createdAt, onRemove, className }: PhotoGridProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();

  const open = (index: number) =>
    dispatch(
      setFullscreenItems({
        items: urls.map((url, i) => ({ id: -(idBase + i), url, type: "image", createdAt })),
        index,
      })
    );

  return (
    <div className={cn("grid grid-cols-3 gap-[calc(var(--u)*8)]", className)}>
      {urls.map((url, i) => (
        <div key={`${i}:${url}`} className="relative aspect-square overflow-hidden rounded-[calc(var(--u)*10)] bg-[rgba(255,255,255,0.04)]">
          <button type="button" onClick={() => open(i)} className="block size-full cursor-zoom-in transition duration-150 hover:opacity-90 active:opacity-75">
            <RemoteImage personal src={url} className="size-full object-cover" fallbackClassName="size-full" iconSize={18} />
          </button>
          {onRemove && (
            <Tooltip label={lang("UI_BILLING_PHOTO_REMOVE")} side="left" className="absolute top-[calc(var(--u)*6)] right-[calc(var(--u)*6)] inline-flex">
              <button
                type="button"
                aria-label={lang("UI_BILLING_PHOTO_REMOVE")}
                onClick={() => onRemove(i)}
                className="flex size-[calc(var(--u)*26)] cursor-pointer items-center justify-center rounded-full bg-[rgba(0,0,0,0.6)] text-[#e52323] transition duration-150 hover:bg-[rgba(0,0,0,0.75)] active:scale-92"
              >
                <Trash2 className="size-[calc(var(--u)*13)]" strokeWidth={2.2} />
              </button>
            </Tooltip>
          )}
        </div>
      ))}
    </div>
  );
}
