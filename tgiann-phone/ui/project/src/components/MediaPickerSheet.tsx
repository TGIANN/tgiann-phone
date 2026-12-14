import { useEffect, useMemo, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { Check, Folder, Video } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import RemoteImage from "@/components/RemoteImage";
import { useBlurFx } from "@/hooks/useBlurFx";
import { useAppTheme } from "@/components/appTheme";
import { cn } from "@/lib/utils";
import { MOCK_GALLERY } from "@/dev/mockNui";
import GlassDropdown from "@/components/GlassDropdown";
import Sheet from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import { TgiGlass } from "@/components/glass/TgiGlass";

interface GalleryItem {
  id: number;
  url: string;
  type: "image" | "video";
  albumId: number | null;
}

interface GalleryAlbum {
  id: number;
  name: string;
}

interface GalleryPayload {
  items?: GalleryItem[];
  albums?: GalleryAlbum[];
}

/** What the picker lists: photos (default), videos or both. */
export type MediaPickKind = "image" | "video" | "both";

const EMPTY_KEYS: Record<MediaPickKind, string> = {
  image: "UI_GAL_EMPTY_PHOTOS",
  video: "UI_GAL_EMPTY_VIDEOS",
  both: "UI_GAL_EMPTY",
};
const TITLE_KEYS: Record<MediaPickKind, string> = {
  image: "UI_PICK_TITLE",
  video: "UI_PICK_TITLE_VIDEOS",
  both: "UI_PICK_TITLE_MEDIA",
};

interface MediaPickerSheetProps {
  open: boolean;
  kind?: MediaPickKind;
  onClose: () => void;
  /** Selection cap (default 4). */
  max?: number;
  /** Picked urls in order, with each one's type. */
  onDone: (urls: string[], types: GalleryItem["type"][]) => void;
  /** App theme key, see appTheme. */
  theme?: string;
}

/** Generic bottom-sheet image picker over the gallery (Figma 239:4861) —
 *  reusable by any app that shares photos (messages, future social apps). */
export default function MediaPickerSheet({
  open,
  kind = "image",
  onClose,
  max = 4,
  onDone,
  theme,
}: MediaPickerSheetProps) {
  const lang = useLang();
  const t = useAppTheme(theme);
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const blurFx = useBlurFx();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [albumId, setAlbumId] = useState<number | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [foldersOpen, setFoldersOpen] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);

  // Every opening starts with a clean selection
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSelected([]);
      setAlbumId(null);
    }
  }

  useEffect(() => {
    if (!open) return;
    fetchNui<GalleryPayload>(
      "galleryList",
      {},
      { mockData: MOCK_GALLERY, mockDelay: 250 },
    )
      .then((res) => {
        setItems(
          (res?.items ?? []).filter(
            (item) => kind === "both" || item.type === kind,
          ),
        );
        setAlbums(res?.albums ?? []);
      })
      .catch(() => {});
  }, [open, kind]);

  // Two-per-row chunks — the picker scrolls through the virtual list like every other list
  const rows = useMemo(() => {
    const visible =
      albumId === null
        ? items
        : items.filter((item) => item.albumId === albumId);
    const chunked: GalleryItem[][] = [];
    for (let i = 0; i < visible.length; i += 2)
      chunked.push(visible.slice(i, i + 2));
    return chunked;
  }, [items, albumId]);

  const toggle = (id: number) => {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= max
          ? prev
          : [...prev, id],
    );
  };

  const done = () => {
    const picked = selected
      .map((id) => items.find((item) => item.id === id))
      .filter((item): item is GalleryItem => Boolean(item));
    onDone(
      picked.map((item) => item.url),
      picked.map((item) => item.type),
    );
    onClose();
  };

  const folderItems = [
    { key: "", label: lang("UI_GAL_RECENT") },
    ...albums.map((album) => ({ key: String(album.id), label: album.name })),
  ];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      height={640}
      zClass="z-40"
      theme={theme}
      title={
        selected.length > 0
          ? `${lang(TITLE_KEYS[kind])} (${selected.length}/${max})`
          : lang(TITLE_KEYS[kind])
      }
    >
      <VirtualList
        items={rows}
        estimateSize={220}
        paddingStart={68}
        paddingEnd={116}
        getItemKey={(row) => row[0]?.id ?? 0}
        renderItem={(row) => (
          <div className="grid grid-cols-2 gap-[calc(var(--u)*8)] pb-[calc(var(--u)*8)]">
            {row.map((item) => {
              const isSelected = selected.includes(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => toggle(item.id)}
                  className={cn(
                    "relative h-[calc(var(--u)*212)] cursor-pointer overflow-hidden rounded-[calc(var(--u)*12)] transition duration-150 active:opacity-80",
                    isSelected && "ring-[calc(var(--u)*2)] ring-[#0089ff]",
                  )}
                >
                  {item.type === "video" ? (
                    <>
                      <video
                        src={item.url}
                        muted
                        preload="metadata"
                        className="size-full object-cover"
                      />
                      <span className="absolute top-[calc(var(--u)*8)] left-[calc(var(--u)*8)] flex size-[calc(var(--u)*24)] items-center justify-center rounded-full bg-[rgba(0,0,0,0.5)]">
                        <Video
                          className="w-[calc(var(--u)*13)] text-white"
                          strokeWidth={2.4}
                        />
                      </span>
                    </>
                  ) : (
                    <RemoteImage personal
                      src={item.url}
                      className="size-full object-cover"
                    />
                  )}
                  {isSelected && (
                    <span
                      className="absolute bottom-[calc(var(--u)*8)] right-[calc(var(--u)*8)] flex size-[calc(var(--u)*22)] items-center justify-center rounded-full bg-[#0089ff]"
                      style={{
                        border: "calc(var(--u) * 1.5) solid #ffffff",
                        boxShadow:
                          "0 calc(var(--u)*2) calc(var(--u)*6) rgba(0,0,0,0.35)",
                      }}
                    >
                      <Check
                        className="w-[calc(var(--u)*12)] text-white"
                        strokeWidth={3.2}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        empty={
          <p
            className="pt-[calc(var(--u)*80)] text-center text-[calc(var(--u)*14)]"
            style={{ color: t.muted }}
          >
            {lang(EMPTY_KEYS[kind])}
          </p>
        }
        className="absolute inset-0 px-[calc(var(--u)*16)]"
      />

      {/* Footer blends into the sheet, sits clear of the home indicator */}
      <TgiGlass
        blur={6}
        enabled={!theme}
        className={cn(
          "absolute inset-x-0 bottom-0 flex h-[calc(var(--u)*100)] items-center justify-between px-[calc(var(--u)*16)] pb-[calc(var(--u)*28)]",
        )}
        style={{
          background: theme
            ? t.bg
            : dark
              ? `rgba(22,24,29,${blurFx ? 0.8 : 0.97})`
              : `rgba(255,255,255,${blurFx ? 0.8 : 0.97})`,
        }}
      >
        <button
          onClick={() => setFoldersOpen(true)}
          className="flex cursor-pointer items-center gap-[calc(var(--u)*4)] rounded-full px-[calc(var(--u)*16)] py-[calc(var(--u)*8)] transition duration-150 hover:opacity-70 active:opacity-50"
          style={{ background: t.button, color: t.text }}
        >
          <Folder className="w-[calc(var(--u)*18)]" strokeWidth={1.8} />
          <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]">
            {albumId === null
              ? lang("UI_PICK_FOLDERS")
              : (albums.find((album) => album.id === albumId)?.name ?? "")}
          </span>
        </button>
        <button
          onClick={done}
          disabled={selected.length === 0}
          className="cursor-pointer rounded-full px-[calc(var(--u)*18)] py-[calc(var(--u)*8)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium transition duration-150 hover:brightness-110 active:scale-96 disabled:cursor-default"
          style={
            selected.length > 0
              ? { background: "#0089ff", color: "#ffffff" }
              : { background: t.button, color: t.muted }
          }
        >
          {`${lang("UI_DONE")} ${selected.length > 0 ? selected.length : ""}`.trim()}
        </button>
      </TgiGlass>

      <GlassDropdown
        open={foldersOpen}
        onClose={() => setFoldersOpen(false)}
        items={folderItems}
        selected={albumId === null ? "" : String(albumId)}
        onSelect={(key) => setAlbumId(key === "" ? null : Number(key))}
        variant={dark ? "glass" : "white"}
        origin="bottom left"
        className="bottom-[calc(var(--u)*108)] left-[calc(var(--u)*16)] top-auto"
      />
    </Sheet>
  );
}
