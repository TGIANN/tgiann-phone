import { useEffect, useMemo, useRef, useState } from "react";
import { useLang } from "@/hooks/useLang";
import { fetchNui } from "@/lib/nui";
import { pickEmojiMedia } from "@/lib/emojiPicker";
import VirtualList from "@/components/VirtualList";
import RemoteImage from "@/components/RemoteImage";
import type { PanelColors } from "@/components/emojiPanel/panelColors";
import { PANEL_SEARCH_INPUT, PanelSearch } from "@/components/emojiPanel/PanelSearch";

interface GifItem {
  id: string;
  url: string;
}

interface GifResult {
  ok: boolean;
  error?: string;
  items?: GifItem[];
  hasMore?: boolean;
}

const COLUMNS = 3;
const SEARCH_DELAY_MS = 350;
const MOCK: GifResult = {
  ok: true,
  items: Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, url: `https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/200w.webp?${i}` })),
  hasMore: false,
};

/** GIPHY GIFs or stickers: trending until something is typed, three columns, more pages while scrolling; a tap sends
 *  it through the panel's opener. */
export default function GiphyTab({ kind, colors }: { kind: "gif" | "sticker"; colors: PanelColors }) {
  const lang = useLang();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<GifItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ticket = useRef(0);
  const sticker = kind === "sticker";

  const load = (offset: number) => {
    const id = ++ticket.current;
    setLoading(true);
    void fetchNui<GifResult>("giphySearch", { kind: sticker ? "stickers" : "gifs", query: query.trim(), offset }, { mockData: MOCK, mockDelay: 300 })
      .catch(() => null)
      .then((res) => {
        if (id !== ticket.current) return;
        setLoading(false);
        if (!res?.ok) {
          setError(res?.error ?? "UI_GIF_FAILED");
          return;
        }
        setError(null);
        setItems((prev) => (offset === 0 ? (res.items ?? []) : [...prev, ...(res.items ?? [])]));
        setHasMore(res.hasMore === true);
      });
  };

  useEffect(() => {
    const timer = window.setTimeout(() => load(0), query ? SEARCH_DELAY_MS : 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const rows = useMemo(() => {
    const out: GifItem[][] = [];
    for (let i = 0; i < items.length; i += COLUMNS) out.push(items.slice(i, i + COLUMNS));
    return out;
  }, [items]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex px-[1.4vh] pt-[1.4vh] pb-[1vh]">
        <PanelSearch colors={colors}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder={lang(sticker ? "UI_GIF_SEARCH_STICKERS" : "UI_GIF_SEARCH_GIFS")}
            className={PANEL_SEARCH_INPUT}
            style={{ color: colors.text }}
          />
        </PanelSearch>
      </div>
      <div className="relative min-h-0 flex-1">
        <VirtualList
          items={rows}
          estimateSize={130}
          gap={8}
          paddingEnd={14}
          getItemKey={(row) => row[0].id}
          onLoadMore={() => hasMore && !loading && load(items.length)}
          hasMore={hasMore}
          loading={loading}
          className="absolute inset-0 px-[1.4vh]"
          empty={
            <p className="pt-[8vh] text-center text-[1.3vh]" style={{ color: colors.muted }}>
              {lang(error ?? (loading ? "UI_GIF_LOADING" : "UI_GIF_EMPTY"))}
            </p>
          }
          renderItem={(row) => (
            <div className="grid grid-cols-3 gap-[calc(var(--u)*8)]">
              {row.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => pickEmojiMedia(kind, item.url)}
                  className="aspect-square cursor-pointer overflow-hidden rounded-[calc(var(--u)*10)] transition duration-150 hover:brightness-110 active:scale-95"
                  style={{ background: sticker ? "transparent" : colors.field }}
                >
                  <RemoteImage src={item.url} className={sticker ? "size-full object-contain" : "size-full object-cover"} />
                </button>
              ))}
            </div>
          )}
        />
      </div>
    </div>
  );
}
