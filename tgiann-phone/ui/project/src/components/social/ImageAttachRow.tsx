import { Trash2 } from "lucide-react";
import RemoteImage from "@/components/RemoteImage";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";

interface ImageAttachRowProps {
  urls: string[];
  onRemove: (index: number) => void;
}

/** Attached pictures of the draft (4 at most) as equal square cells that always fit the card width, each with a remove button. */
export default function ImageAttachRow({ urls, onRemove }: ImageAttachRowProps) {
  const lang = useLang();
  if (urls.length === 0) return null;
  return (
    <div className="grid gap-[calc(var(--u)*8)] px-[calc(var(--u)*4)] pt-[calc(var(--u)*10)]" style={{ gridTemplateColumns: `repeat(${Math.max(urls.length, 2)}, minmax(0, 1fr))` }}>
      {urls.map((url, i) => (
        <div key={`${url}-${i}`} className="relative aspect-square min-w-0 overflow-hidden rounded-[calc(var(--u)*13)]">
          <RemoteImage personal src={url} className="size-full object-cover" />
          <span className="absolute top-[calc(var(--u)*4)] right-[calc(var(--u)*4)] flex">
            <IconButton label={lang("UI_SOCIAL_COMPOSE_REMOVE_IMAGE")} size={26} onClick={() => onRemove(i)} style={{ background: "rgba(0,0,0,0.6)", color: "#ffffff" }}>
              <Trash2 className="size-[calc(var(--u)*14)]" strokeWidth={2.2} />
            </IconButton>
          </span>
        </div>
      ))}
    </div>
  );
}
