import { Folder, Plus } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import RemoteImage from "@/components/RemoteImage";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import type { GalleryItem } from "@/store/gallerySlice";
import MediaGrid, { type TileHandlers } from "@/components/apps/gallery/MediaGrid";

interface CollectionViewProps {
  onOpenAlbum: (id: number) => void;
  onCreateAlbum: () => void;
  handlers: TileHandlers;
}

/** Collection tab: album folders + latest media. */
export default function CollectionView({ onOpenAlbum, onCreateAlbum, handlers }: CollectionViewProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const items = useAppSelector((s) => s.gallery.items);
  const albums = useAppSelector((s) => s.gallery.albums);

  const coverOf = (albumId: number): GalleryItem | undefined => items.find((i) => i.albumId === albumId);
  const countOf = (albumId: number) => items.filter((i) => i.albumId === albumId).length;

  return (
    <div className="flex flex-col gap-[calc(var(--u)*20)]">
      <div>
        <p className="mb-[calc(var(--u)*10)] text-[calc(var(--u)*15)] font-semibold" style={{ color: t.text }}>
          {lang("UI_GAL_ALBUMS")}
        </p>
        <div className="grid grid-cols-2 gap-[calc(var(--u)*8)]">
          {albums.map((album) => {
            const cover = coverOf(album.id);
            return (
              <button
                key={album.id}
                onClick={() => onOpenAlbum(album.id)}
                className="relative h-[calc(var(--u)*130)] cursor-pointer overflow-hidden rounded-[calc(var(--u)*12)] transition duration-150 active:opacity-80"
                style={{ background: t.card }}
              >
                {cover &&
                  (cover.type === "image" ? (
                    <RemoteImage personal src={cover.url} className="size-full object-cover" loading="lazy" />
                  ) : (
                    <video src={cover.url} muted className="size-full object-cover" />
                  ))}
                {!cover && (
                  <span className="flex size-full items-center justify-center">
                    <Folder className="w-[calc(var(--u)*34)]" style={{ color: t.muted }} strokeWidth={1.6} />
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-[calc(var(--u)*10)] pb-[calc(var(--u)*8)] pt-[calc(var(--u)*18)]">
                  <span className="truncate text-[calc(var(--u)*13)] font-semibold text-white">{album.name}</span>
                  <span className="text-[calc(var(--u)*11)] text-white/80">{countOf(album.id)}</span>
                </span>
              </button>
            );
          })}
          <button
            onClick={onCreateAlbum}
            className="flex h-[calc(var(--u)*130)] cursor-pointer flex-col items-center justify-center gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*12)] border-[calc(var(--u)*1.5)] border-dashed transition duration-150 active:opacity-70"
            style={{ borderColor: t.divider, color: t.muted }}
          >
            <Plus className="w-[calc(var(--u)*22)]" strokeWidth={2.2} />
            <span className="text-[calc(var(--u)*13)] font-medium">{lang("UI_GAL_NEW_ALBUM")}</span>
          </button>
        </div>
      </div>

      <div>
        <p className="mb-[calc(var(--u)*10)] text-[calc(var(--u)*15)] font-semibold" style={{ color: t.text }}>
          {lang("UI_GAL_RECENT")}
        </p>
        <MediaGrid items={items.slice(0, 6)} handlers={handlers} />
      </div>
    </div>
  );
}
