import { useEffect, useRef, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { Maximize } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  assignToAlbum,
  removeGalleryItems,
  setFullscreenItem,
  type GalleryItem,
} from "@/store/gallerySlice";
import { setLockWallpaper } from "@/store/settingsSlice";
import { CUSTOM_WALLPAPER } from "@/lib/wallpapers";
import { useLang } from "@/hooks/useLang";
import RemoteImage from "@/components/RemoteImage";
import { cn } from "@/lib/utils";
import { useBlurFx } from "@/hooks/useBlurFx";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import GlassButton from "@/components/GlassButton";
import GlassDropdown from "@/components/GlassDropdown";
import Dialog from "@/components/Dialog";
import { TgiGlass } from "@/components/glass/TgiGlass";
import { calendarLocale } from "@/components/apps/calendar/calendarFormat";
import GalleryViewerBar, { type ViewerAction } from "@/components/apps/gallery/GalleryViewerBar";
import GalleryShareSheet from "@/components/apps/gallery/GalleryShareSheet";
import { galleryToast } from "@/components/apps/gallery/galleryToast";
import NewAlbumDialog from "@/components/apps/gallery/NewAlbumDialog";
import BackChevron from "@/components/BackChevron";

interface GalleryViewerProps {
  item: GalleryItem;
  onClose: () => void;
}

/** Media detail page: back / fullscreen, the media card with its date and time, and the Photos style toolbar
 *  (share, use as wallpaper, album, delete). */
export default function GalleryViewer({ item, onClose }: GalleryViewerProps) {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const blurFx = useBlurFx();
  const lang = useLang();
  const sync = useSyncSettings();
  const themeName = useAppSelector((s) => s.settings.theme);
  const albums = useAppSelector((s) => s.gallery.albums);
  const fullscreenItem = useAppSelector((s) => s.gallery.fullscreenItem);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [panel, setPanel] = useState<ViewerAction | "newAlbum" | null>(null);

  // The fullscreen overlay plays its own copy — silence the in-phone one
  useEffect(() => {
    if (fullscreenItem) videoRef.current?.pause();
  }, [fullscreenItem]);
  const variant =
    themeName === "light" ? ("white" as const) : ("glass" as const);

  const created = new Date(item.createdAt);
  const dateLabel = created.toLocaleDateString(calendarLocale(), {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timeLabel = created.toLocaleTimeString(calendarLocale(), {
    hour: "2-digit",
    minute: "2-digit",
  });

  const deleteItem = () => {
    fetchNui("galleryDelete", { ids: [item.id] }, { mockData: true }).catch(
      () => {},
    );
    dispatch(removeGalleryItems([item.id]));
    onClose();
  };

  const useAsWallpaper = () => {
    setPanel(null);
    dispatch(setLockWallpaper({ id: CUSTOM_WALLPAPER, custom: item.url }));
    sync();
    galleryToast("UI_GAL_WALLPAPER_SET");
  };

  const moveToAlbum = (albumId: number | null) => {
    fetchNui("albumAssign", { ids: [item.id], albumId }, { mockData: true }).catch(() => {});
    dispatch(assignToAlbum({ ids: [item.id], albumId }));
    galleryToast(albumId === null ? "UI_GAL_REMOVED_FROM_ALBUM" : "UI_GAL_ADDED_TO_ALBUM");
  };

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      {/* Top actions */}
      <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] flex items-center justify-between">
        <GlassButton onPress={onClose} variant={variant}>
          <BackChevron />
        </GlassButton>
        <GlassButton
          onPress={() => dispatch(setFullscreenItem(item))}
          variant={variant}
        >
          <Maximize className="w-[calc(var(--u)*20)]" strokeWidth={2.2} />
        </GlassButton>
      </div>

      {/* Media keeps its natural orientation (portrait stays portrait), meta flows under it */}
      <div className="absolute inset-x-0 top-[calc(var(--u)*116)] bottom-[calc(var(--u)*88)] flex flex-col items-center gap-[calc(var(--u)*18)] overflow-y-auto px-[calc(var(--u)*12)] pb-[calc(var(--u)*28)] pt-[calc(var(--u)*8)] [&::-webkit-scrollbar]:hidden">
        {item.type === "image" ? (
          <button
            onClick={() => dispatch(setFullscreenItem(item))}
            className="relative shrink-0 cursor-zoom-in p-0"
          >
            {/* Portrait shots reproduce the phone-screen framing (sides cropped) */}
            <RemoteImage personal
              src={item.url}
              className={
                item.orientation === "portrait"
                  ? "h-[calc(var(--u)*440)] w-[calc(var(--u)*203)] rounded-[calc(var(--u)*16)] object-cover"
                  : item.orientation === "square"
                    ? "size-[calc(var(--u)*360)] rounded-[calc(var(--u)*16)] object-cover"
                    : "max-h-[calc(var(--u)*440)] max-w-full rounded-[calc(var(--u)*16)] object-contain"
              }
              fallbackClassName="h-[calc(var(--u)*240)] w-[calc(var(--u)*320)]"
              iconSize={36}
              label={lang("UI_IMAGE_UNAVAILABLE")}
            />
            <TgiGlass
              as="span"
              blur={6}
              rim
              className={cn(
                "pointer-events-none absolute bottom-[calc(var(--u)*10)] right-[calc(var(--u)*10)] flex size-[calc(var(--u)*30)] items-center justify-center rounded-full",
                blurFx ? "bg-black/40" : "bg-black/60",
              )}
            >
              <Maximize
                className="w-[calc(var(--u)*14)] text-white"
                strokeWidth={2.2}
              />
            </TgiGlass>
          </button>
        ) : (
          <video
            ref={videoRef}
            src={item.url}
            className="max-h-[calc(var(--u)*440)] max-w-full shrink-0 rounded-[calc(var(--u)*16)]"
            controls
            autoPlay
          />
        )}

        <div className="flex w-full flex-col gap-[calc(var(--u)*14)] px-[calc(var(--u)*10)]">
          <div className="flex items-center justify-between text-[calc(var(--u)*12)] font-medium uppercase">
            <span style={{ color: t.text }}>{lang("UI_GAL_DATE")}</span>
            <span style={{ color: t.muted }}>{dateLabel}</span>
          </div>
          <div className="flex items-center justify-between text-[calc(var(--u)*12)] font-medium uppercase">
            <span style={{ color: t.text }}>{lang("UI_GAL_TIME")}</span>
            <span style={{ color: t.muted }}>{timeLabel}</span>
          </div>
        </div>

      </div>

      <GalleryViewerBar video={item.type === "video"} onAction={setPanel} />

      <GlassDropdown
        open={panel === "album"}
        onClose={() => setPanel(null)}
        variant={variant}
        className="bottom-[calc(var(--u)*96)] left-1/2 -ml-[calc(var(--u)*85)]"
        selected={item.albumId != null ? String(item.albumId) : undefined}
        onSelect={(key) => (key === "__new" ? setPanel("newAlbum") : moveToAlbum(key === "__none" ? null : Number(key)))}
        items={[
          ...albums.map((album) => ({ key: String(album.id), label: album.name })),
          ...(item.albumId != null ? [{ key: "__none", label: lang("UI_GAL_REMOVE_FROM_ALBUM") }] : []),
          { key: "__new", label: lang("UI_GAL_NEW_ALBUM") },
        ]}
      />

      <NewAlbumDialog open={panel === "newAlbum"} onClose={() => setPanel(null)} onCreated={(album) => moveToAlbum(album.id)} />

      <GalleryShareSheet open={panel === "share"} item={item} onClose={() => setPanel(null)} />

      <Dialog
        open={panel === "wallpaper"}
        title={lang("UI_GAL_WALLPAPER_Q")}
        message={lang("UI_GAL_WALLPAPER_HINT")}
        onClose={() => setPanel(null)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setPanel(null) },
          { label: lang("UI_GAL_SET"), onPress: useAsWallpaper, bold: true },
        ]}
      />

      <Dialog
        open={panel === "delete"}
        title={lang(item.type === "video" ? "UI_GAL_DELETE_VIDEO_Q" : "UI_GAL_DELETE_PHOTO_Q")}
        message={lang("UI_GAL_DELETE_HINT")}
        onClose={() => setPanel(null)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setPanel(null) },
          { label: lang("UI_GAL_DELETE"), onPress: deleteItem, danger: true, bold: true },
        ]}
      />
    </div>
  );
}
