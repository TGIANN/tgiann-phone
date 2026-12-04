import { useState } from "react";
import { faFaceSmile, faImages } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import Sheet from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import MediaPickerSheet from "@/components/MediaPickerSheet";
import WallpaperThumb from "@/components/setup/wallpaper/WallpaperThumb";
import { useGalleryTheme } from "@/components/home/widgetGallery/galleryTheme";
import { CUSTOM_WALLPAPER, TGI_AVATAR_WALLPAPER, WALLPAPERS, getWallpaper } from "@/lib/wallpapers";
import type { LockWallpaper } from "@/lib/lockScreen";

const PER_ROW = 3;
const HEADER_H = 58;
const SOURCES_H = 84;
const SECTION_H = 40;

/** Wallpaper picker (Add New Wallpaper): Photos and TGI Avatar sources on top, the built in collection below. */
export default function WallpaperSheet({ open, title, value, onPick, onClose }: { open: boolean; title: string; value?: LockWallpaper; onPick: (wallpaper: LockWallpaper) => void; onClose: () => void }) {
  const lang = useLang();
  const theme = useGalleryTheme();
  const tgiAvatar = useAppSelector((s) => s.settings.tgiAvatar);
  const [gallery, setGallery] = useState(false);
  const entries: LockWallpaper[] = [...(value?.id === CUSTOM_WALLPAPER && value.custom ? [value] : []), ...Object.keys(WALLPAPERS).map((id) => ({ id }))];
  const rows = Array.from({ length: Math.ceil(entries.length / PER_ROW) }, (_, i) => entries.slice(i * PER_ROW, i * PER_ROW + PER_ROW));
  const sources = [
    { key: "photos", icon: faImages, color: "#0a84ff", label: lang("UI_LOCKEDIT_PHOTOS"), onPress: () => setGallery(true) },
    ...(tgiAvatar ? [{ key: "tgiAvatar", icon: faFaceSmile, color: "#ff9f0a", label: lang("UI_LOCKEDIT_TGI_AVATAR"), onPress: () => onPick({ id: TGI_AVATAR_WALLPAPER }) }] : []),
  ];

  const header = (
    <>
      <div className="flex items-center justify-between px-[calc(var(--u)*20)]" style={{ height: `calc(var(--u) * ${HEADER_H})` }}>
        <span className="truncate text-[calc(var(--u)*20)] leading-[calc(var(--u)*24)] font-bold" style={{ color: theme.text }}>
          {title}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-[calc(var(--u)*32)] shrink-0 cursor-pointer items-center rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*15)] font-semibold outline-none transition-opacity duration-150 hover:opacity-80 active:opacity-60"
          style={{ background: theme.segmented.track, color: theme.accent }}
        >
          {lang("UI_CANCEL")}
        </button>
      </div>
      <div className="flex gap-[calc(var(--u)*10)] px-[calc(var(--u)*16)]" style={{ height: `calc(var(--u) * ${SOURCES_H - 8})` }}>
        {sources.map((source) => (
          <button
            key={source.key}
            type="button"
            onClick={source.onPress}
            className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*18)] outline-none transition duration-150 hover:brightness-110 active:scale-97"
            style={{ background: theme.card }}
          >
            <span className="flex" style={{ color: source.color }}>
              <FaIcon icon={source.icon} className="size-[calc(var(--u)*22)]" />
            </span>
            <span className="text-[calc(var(--u)*13)] leading-none font-semibold" style={{ color: theme.text }}>
              {source.label}
            </span>
          </button>
        ))}
      </div>
      <p className="flex items-end px-[calc(var(--u)*20)] pb-[calc(var(--u)*10)] text-[calc(var(--u)*17)] leading-none font-bold" style={{ height: `calc(var(--u) * ${SECTION_H})`, color: theme.text }}>
        {lang("UI_LOCKEDIT_COLLECTIONS")}
      </p>
    </>
  );

  return (
    <>
      <Sheet open={open} onClose={onClose} height={720} background={theme.sheet} zClass="z-40" header={header}>
        <VirtualList
          items={rows}
          estimateSize={210}
          gap={12}
          paddingStart={HEADER_H + SOURCES_H + SECTION_H + 4}
          paddingEnd={34}
          getItemKey={(row) => row[0].custom ?? row[0].id}
          className="absolute inset-0"
          renderItem={(row) => (
            <div className="grid grid-cols-3 gap-[calc(var(--u)*12)] px-[calc(var(--u)*16)]">
              {row.map((entry) => (
                <WallpaperThumb
                  key={entry.custom ?? entry.id}
                  def={getWallpaper(entry.id, entry.custom ?? "", tgiAvatar)}
                  label={lang(`UI_WALLPAPER_${entry.id.toUpperCase()}`)}
                  selected={value?.id === entry.id}
                  bg={theme.sheet}
                  placeholder={theme.card}
                  onPick={() => onPick(entry)}
                />
              ))}
            </div>
          )}
        />
      </Sheet>
      <MediaPickerSheet
        open={gallery}
        max={1}
        onClose={() => setGallery(false)}
        onDone={(urls) => {
          setGallery(false);
          if (urls[0]) onPick({ id: CUSTOM_WALLPAPER, custom: urls[0] });
        }}
      />
    </>
  );
}
