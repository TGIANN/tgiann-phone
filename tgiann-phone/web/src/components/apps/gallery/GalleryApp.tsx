import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { fetchNui } from "@/lib/nui";
import { FolderPlus, Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  setGalleryData,
  removeGalleryItems,
  removeAlbum,
  assignToAlbum,
  type GalleryAlbum,
  type GalleryItem,
  type GalleryPayload,
} from "@/store/gallerySlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import { MOCK_GALLERY } from "@/dev/mockNui";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import Tooltip from "@/components/Tooltip";
import NewAlbumDialog from "@/components/apps/gallery/NewAlbumDialog";
import AddFromUrlDialog from "@/components/apps/gallery/AddFromUrlDialog";
import GlassButton from "@/components/GlassButton";
import GlassDropdown from "@/components/GlassDropdown";
import SvgIcon from "@/components/SvgIcon";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import GalleryViewer from "@/components/apps/gallery/GalleryViewer";
import NavStack from "@/components/nav/NavStack";
import MediaGrid, { type TileHandlers } from "@/components/apps/gallery/MediaGrid";
import CollectionView from "@/components/apps/gallery/CollectionView";
import MemoriesView from "@/components/apps/gallery/MemoriesView";
import searchSvg from "@/assets/gallery/search.svg?raw";
import filterSvg from "@/assets/gallery/filter.svg?raw";
import moreSvg from "@/assets/gallery/more.svg?raw";
import albumsSvg from "@/assets/gallery/albums.svg?raw";
import photosSvg from "@/assets/gallery/photos.svg?raw";
import saturnSvg from "@/assets/gallery/saturn.svg?raw";
import closeSvg from "@/assets/gallery/close.svg?raw";
import shareSvg from "@/assets/gallery/share.svg?raw";
import trashSvg from "@/assets/gallery/trash.svg?raw";
import { calendarLocale } from "@/components/apps/calendar/calendarFormat";
import BackChevron from "@/components/BackChevron";

const LONG_PRESS_MS = 380;
type TypeFilter = "all" | "image" | "video";
type GalleryTab = "collection" | "archive" | "memories";

export default function GalleryApp() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const items = useAppSelector((s) => s.gallery.items);
  const albums = useAppSelector((s) => s.gallery.albums);
  const loaded = useAppSelector((s) => s.gallery.loaded);
  const themeName = useAppSelector((s) => s.settings.theme);
  const [tab, setTab] = useState<GalleryTab>("archive");
  const [openAlbumId, setOpenAlbumId] = useState<number | null>(null);
  const [viewerPick, setViewerItem] = useState<GalleryItem | null>(null);
  // Viewer item deleted elsewhere (fullscreen trash) drops back to the grid
  const viewerItem = viewerPick && items.some((i) => i.id === viewerPick.id) ? viewerPick : null;
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [albumMenuOpen, setAlbumMenuOpen] = useState(false);
  const [newAlbumOpen, setNewAlbumOpen] = useState(false);
  const [addUrlOpen, setAddUrlOpen] = useState(false);
  const [search, setSearch] = useState("");
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const edge = useScrollEdge(tab);
  const anim = useAnim();
  const buttonVariant = themeName === "light" ? ("white" as const) : ("glass" as const);
  const openAlbum = openAlbumId !== null ? albums.find((a) => a.id === openAlbumId) : undefined;

  useEffect(() => {
    if (loaded) return;
    fetchNui<GalleryPayload>("galleryList", {}, { mockData: MOCK_GALLERY, mockDelay: 300 })
      .then((data) => dispatch(setGalleryData(data)))
      .catch(() => {});
  }, [loaded, dispatch]);

  const query = search.trim().toLowerCase();
  const matches = (item: GalleryItem) => {
    if (typeFilter !== "all" && item.type !== typeFilter) return false;
    if (!query) return true;
    const date = new Date(item.createdAt);
    const haystack = `${item.type} ${date.toLocaleDateString(calendarLocale())} ${date.toLocaleDateString(calendarLocale(), { month: "long", weekday: "long" })}`.toLowerCase();
    return haystack.includes(query);
  };
  const rootItems = items.filter(matches);
  const albumItems = openAlbumId === null ? [] : items.filter((item) => item.albumId === openAlbumId && matches(item));

  const exitSelection = () => {
    setSelecting(false);
    setSelected([]);
    setAlbumMenuOpen(false);
  };

  const deleteSelected = () => {
    if (!selected.length) return;
    fetchNui("galleryDelete", { ids: selected }, { mockData: true }).catch(() => {});
    dispatch(removeGalleryItems(selected));
    exitSelection();
  };

  const assignSelected = (albumId: number | null) => {
    fetchNui("albumAssign", { ids: selected, albumId }, { mockData: true }).catch(() => {});
    dispatch(assignToAlbum({ ids: selected, albumId }));
    exitSelection();
  };

  const onAlbumCreated = (album: GalleryAlbum) => {
    if (selecting && selected.length) assignSelected(album.id);
  };

  const deleteOpenAlbum = () => {
    if (openAlbumId === null) return;
    fetchNui("albumDelete", { id: openAlbumId }, { mockData: true }).catch(() => {});
    dispatch(removeAlbum(openAlbumId));
    setOpenAlbumId(null);
  };

  const handlers: TileHandlers = {
    selecting,
    selected,
    onPress: (item) => {
      if (longPressed.current) return;
      if (selecting) {
        setSelected((prev) => (prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]));
      } else {
        setViewerItem(item);
      }
    },
    onPressDown: (item) => {
      longPressed.current = false;
      pressTimer.current = setTimeout(() => {
        longPressed.current = true;
        setSelecting(true);
        setSelected([item.id]);
      }, LONG_PRESS_MS);
    },
    onPressCancel: () => {
      if (pressTimer.current) clearTimeout(pressTimer.current);
    },
  };

  const switchTab = (next: GalleryTab) => {
    setTab(next);
    setOpenAlbumId(null);
    exitSelection();
  };

  const bar = (
    <GalleryBar
      selecting={selecting}
      canAct={selected.length > 0}
      tab={tab}
      onTab={switchTab}
      onAlbumMenu={() => setAlbumMenuOpen(true)}
      onDelete={deleteSelected}
    />
  );

  return (
    <div className="absolute inset-0 overflow-hidden transition-colors duration-200" style={{ background: t.bg }}>
      <NavStack
        screens={
          openAlbum
            ? [
                {
                  key: `album-${openAlbum.id}`,
                  node: (
                    <AlbumScreen
                      album={openAlbum}
                      items={albumItems}
                      handlers={handlers}
                      selecting={selecting}
                      selectedCount={selected.length}
                      buttonVariant={buttonVariant}
                      onBack={() => setOpenAlbumId(null)}
                      onDelete={deleteOpenAlbum}
                      onExitSelection={exitSelection}
                      bar={bar}
                    />
                  ),
                },
              ]
            : []
        }
        modal={viewerItem ? <GalleryViewer item={viewerItem} onClose={() => setViewerItem(null)} /> : null}
        modalKey={`viewer-${viewerItem?.id ?? 0}`}
        modalBg={t.bg}
      >
        <div className="absolute inset-0" style={{ background: t.bg }}>
          <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} />

          {/* Header: selection row or the search row */}
          <AnimatePresence mode="popLayout" initial={false}>
            {selecting ? (
              <SelectHeader key="hdr-select" count={selected.length} onClose={exitSelection} variant={buttonVariant} />
            ) : (
              <motion.div key="hdr-search" {...anim.crossfade} className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex items-center gap-[calc(var(--u)*8)]">
                <div className="flex h-[calc(var(--u)*44)] flex-1 items-center gap-[calc(var(--u)*8)] rounded-full px-[calc(var(--u)*16)]" style={{ background: t.card, color: t.muted }}>
                  <SvgIcon svg={searchSvg} className="size-[calc(var(--u)*20)] shrink-0" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={lang("UI_GAL_SEARCH")}
                    className="w-full bg-transparent text-[calc(var(--u)*14)] outline-none placeholder:opacity-70"
                    style={{ color: t.text }}
                  />
                </div>
                <Tooltip label={lang("UI_GAL_ADD_URL")} asChild>
                  <GlassButton onPress={() => setAddUrlOpen(true)} variant={buttonVariant}>
                    <FaIcon icon={faPlus} className="size-[calc(var(--u)*18)]" />
                  </GlassButton>
                </Tooltip>
                <GlassButton onPress={() => setFilterOpen(!filterOpen)} active={typeFilter !== "all"} variant={buttonVariant}>
                  <SvgIcon svg={filterSvg} className="size-[calc(var(--u)*22)]" />
                </GlassButton>
                <GlassButton onPress={() => setSelecting(true)} variant={buttonVariant}>
                  <SvgIcon svg={moreSvg} className="size-[calc(var(--u)*22)] rotate-90" />
                </GlassButton>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Content: tabs crossfade in place */}
          <div
            onScroll={edge.onScroll}
            className="absolute inset-0 overflow-y-auto px-[calc(var(--u)*16)] pt-[calc(var(--u)*124)] pb-[calc(var(--u)*100)] [&::-webkit-scrollbar]:hidden"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={tab} {...anim.tabSwitch}>
                {tab === "collection" && !selecting ? (
                  <CollectionView onOpenAlbum={setOpenAlbumId} onCreateAlbum={() => setNewAlbumOpen(true)} handlers={handlers} />
                ) : tab === "memories" ? (
                  <MemoriesView items={rootItems} handlers={handlers} />
                ) : (
                  <>
                    {rootItems.length === 0 && (
                      <p className="pt-[calc(var(--u)*120)] text-center text-[calc(var(--u)*14)]" style={{ color: t.muted }}>
                        {lang("UI_GAL_EMPTY")}
                      </p>
                    )}
                    <MediaGrid items={rootItems} handlers={handlers} />
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {bar}
        </div>
      </NavStack>

      {!selecting && (
        <GlassDropdown
          open={filterOpen}
          onClose={() => setFilterOpen(false)}
          variant={buttonVariant}
          className="right-[calc(var(--u)*68)] top-[calc(var(--u)*112)]"
          selected={typeFilter}
          onSelect={(key) => setTypeFilter(key as TypeFilter)}
          items={[
            { key: "all", label: lang("UI_GAL_FILTER_ALL") },
            { key: "image", label: lang("UI_GAL_FILTER_PHOTOS") },
            { key: "video", label: lang("UI_GAL_FILTER_VIDEOS") },
          ]}
        />
      )}

      {/* Album picker for the current selection */}
      <GlassDropdown
        open={albumMenuOpen}
        onClose={() => setAlbumMenuOpen(false)}
        variant={buttonVariant}
        className="bottom-[calc(var(--u)*96)] left-1/2 -ml-[calc(var(--u)*85)]"
        onSelect={(key) => {
          if (key === "__new") setNewAlbumOpen(true);
          else if (key === "__none") assignSelected(null);
          else assignSelected(Number(key));
        }}
        items={[
          ...albums.map((album) => ({ key: String(album.id), label: album.name })),
          { key: "__none", label: lang("UI_GAL_REMOVE_FROM_ALBUM") },
          { key: "__new", label: lang("UI_GAL_NEW_ALBUM") },
        ]}
      />

      <NewAlbumDialog open={newAlbumOpen} onClose={() => setNewAlbumOpen(false)} onCreated={onAlbumCreated} />
      <AddFromUrlDialog open={addUrlOpen} onClose={() => setAddUrlOpen(false)} />
    </div>
  );
}

type ButtonVariant = "glass" | "white";

/** Selection header: close on the left, "N selected" centered. */
function SelectHeader({ count, onClose, variant }: { count: number; onClose: () => void; variant: ButtonVariant }) {
  const t = useSettingsTheme();
  const lang = useLang();
  const anim = useAnim();
  return (
    <motion.div {...anim.crossfade} className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex h-[calc(var(--u)*44)] items-center">
      <GlassButton onPress={onClose} variant={variant}>
        <SvgIcon svg={closeSvg} className="size-[calc(var(--u)*22)]" />
      </GlassButton>
      <p className="pointer-events-none absolute inset-x-0 text-center text-[calc(var(--u)*18)]" style={{ color: t.text }}>
        {lang("UI_GAL_SELECTED", count)}
      </p>
    </motion.div>
  );
}

interface GalleryBarProps {
  selecting: boolean;
  canAct: boolean;
  tab: GalleryTab;
  onTab: (tab: GalleryTab) => void;
  onAlbumMenu: () => void;
  onDelete: () => void;
}

/** Bottom bar: the three tabs, or the selection actions. */
function GalleryBar({ selecting, canAct, tab, onTab, onAlbumMenu, onDelete }: GalleryBarProps) {
  const t = useSettingsTheme();
  const themeName = useAppSelector((s) => s.settings.theme);
  return (
    <div
      className="absolute inset-x-0 bottom-0 z-10 flex h-[calc(var(--u)*88)] items-center justify-center gap-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]"
      style={{ background: themeName === "light" ? "#ffffff" : "#1f2228" }}
    >
      {selecting ? (
        <>
          <button className="flex size-[calc(var(--u)*44)] items-center justify-center opacity-40" style={{ color: t.text }}>
            <SvgIcon svg={shareSvg} className="size-[calc(var(--u)*24)]" />
          </button>
          <button
            onClick={onAlbumMenu}
            disabled={!canAct}
            className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center transition duration-150 active:opacity-60 disabled:opacity-40"
            style={{ color: t.text }}
          >
            <FolderPlus className="w-[calc(var(--u)*24)]" strokeWidth={2} />
          </button>
          <button
            onClick={onDelete}
            disabled={!canAct}
            className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center text-[#ff453a] transition duration-150 active:opacity-60 disabled:opacity-40"
          >
            <SvgIcon svg={trashSvg} className="size-[calc(var(--u)*24)]" />
          </button>
        </>
      ) : (
        (
          [
            { key: "collection", svg: albumsSvg },
            { key: "archive", svg: photosSvg },
            { key: "memories", svg: saturnSvg },
          ] as const
        ).map(({ key, svg }) => (
          <button
            key={key}
            onClick={() => onTab(key)}
            className={cn(
              "flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150",
              tab === key ? "bg-[rgba(0,137,255,0.1)] text-[#0089ff]" : "opacity-40"
            )}
            style={tab === key ? undefined : { color: t.text }}
          >
            <SvgIcon svg={svg} className="size-[calc(var(--u)*24)]" />
          </button>
        ))
      )}
    </div>
  );
}

interface AlbumScreenProps {
  album: GalleryAlbum;
  items: GalleryItem[];
  handlers: TileHandlers;
  selecting: boolean;
  selectedCount: number;
  buttonVariant: ButtonVariant;
  onBack: () => void;
  onDelete: () => void;
  onExitSelection: () => void;
  bar: ReactNode;
}

/** One album, pushed over the gallery: back / name / delete header and its grid. */
function AlbumScreen({ album, items, handlers, selecting, selectedCount, buttonVariant, onBack, onDelete, onExitSelection, bar }: AlbumScreenProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const anim = useAnim();
  const edge = useScrollEdge(album.id);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} />
      <AnimatePresence mode="popLayout" initial={false}>
        {selecting ? (
          <SelectHeader key="hdr-select" count={selectedCount} onClose={onExitSelection} variant={buttonVariant} />
        ) : (
          <motion.div key="hdr-album" {...anim.crossfade} className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex h-[calc(var(--u)*44)] items-center justify-between">
            <GlassButton onPress={onBack} variant={buttonVariant}>
              <BackChevron />
            </GlassButton>
            <p className="pointer-events-none absolute inset-x-0 text-center text-[calc(var(--u)*18)] font-medium" style={{ color: t.text }}>
              {album.name}
            </p>
            <GlassButton onPress={onDelete} active activeBg="#e03737">
              <Trash2 className="w-[calc(var(--u)*20)] text-white" strokeWidth={2.2} />
            </GlassButton>
          </motion.div>
        )}
      </AnimatePresence>
      <div
        onScroll={edge.onScroll}
        className="absolute inset-0 overflow-y-auto px-[calc(var(--u)*16)] pt-[calc(var(--u)*124)] pb-[calc(var(--u)*100)] [&::-webkit-scrollbar]:hidden"
      >
        {items.length === 0 && (
          <p className="pt-[calc(var(--u)*120)] text-center text-[calc(var(--u)*14)]" style={{ color: t.muted }}>
            {lang("UI_GAL_EMPTY")}
          </p>
        )}
        <MediaGrid items={items} handlers={handlers} />
      </div>
      {bar}
    </div>
  );
}
