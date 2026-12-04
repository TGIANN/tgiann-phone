import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  measureElement as measureRow,
  useVirtualizer,
  type Virtualizer,
} from "@tanstack/react-virtual";
import { cn } from "@/lib/utils";
import { useAfterFirstFrame } from "@/hooks/useAfterFirstFrame";
import { uPx } from "@/lib/phoneUnits";

/** Phone canvas in u: the first render sizes the viewport from it instead of reading the DOM. */
const SCREEN_W = 390;
const SCREEN_H = 844;

/** Old CEF reports sub-pixel scroll offsets; a 1px "at the bottom" test would miss. */
const END_THRESHOLD_PX = 4;

/** Rows mounting below the viewport keep their estimate until the ResizeObserver sizes them after the next layout, so overscan rows never force a layout. */
function measureRowLazily(
  el: Element,
  entry: ResizeObserverEntry | undefined,
  inst: Virtualizer<HTMLDivElement, Element>,
) {
  if (!entry) {
    const item = inst.measurementsCache[inst.indexFromElement(el)];
    if (
      item &&
      item.start > (inst.scrollOffset ?? 0) + (inst.scrollRect?.height ?? 0)
    )
      return item.size;
  }
  return measureRow(el, entry, inst);
}

interface RowProps<T> {
  item: T;
  index: number;
  render: (item: T, index: number) => ReactNode;
}

/** A row re-renders only when its item, index or renderItem changes, not when the list re-positions rows. */
const Row = memo(function Row({ item, index, render }: RowProps<unknown>) {
  return render(item, index);
}) as <T>(props: RowProps<T>) => ReactNode;

interface VirtualListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  /** Estimated row height in u units — rows self-measure after mount, a close guess is enough. */
  estimateSize: number;
  /** Row gap in u units. */
  gap?: number;
  /** Scroll content insets in u units (replaces pt/pb on the container). */
  paddingStart?: number;
  paddingEnd?: number;
  overscan?: number;
  /** Stable row identity — required when items prepend/reorder so measurements follow the row. */
  getItemKey?: (item: T, index: number) => string | number;
  /** "end" = chat/log list: opens pinned to the bottom and follows new rows while the
   *  viewer is at the bottom; older rows prepended above keep the visible row still.
   *  Needs getItemKey. */
  anchor?: "start" | "end";
  /** Bottom pin gained/lost (chat: drives the "new messages" pill). anchor="end" only. */
  onAtEndChange?: (atEnd: boolean) => void;
  /** Infinite scroll: called when the loader row scrolls into view. Omit for plain virtual lists. */
  onLoadMore?: () => void;
  /** Where the loader row lives — "start" for chat history (older rows load above). */
  loadMoreAt?: "start" | "end";
  /** More pages exist — keeps the loader row rendered. */
  hasMore?: boolean;
  /** A page fetch is in flight — pauses onLoadMore. Also true while the first page loads. */
  loading?: boolean;
  /** Custom loader row; a neutral spinner by default. */
  loader?: ReactNode;
  /** Rendered instead of the list when there is nothing to show (and nothing loading). */
  empty?: ReactNode;
  /** Filled with a jump-to-row function (alphabet index bars etc.). */
  scrollToIndexRef?: React.MutableRefObject<((index: number) => void) | null>;
  /** Filled with a jump-to-bottom function (chat: own message sent, "new messages" pill). */
  scrollToEndRef?: React.MutableRefObject<
    ((behavior?: "auto" | "smooth") => void) | null
  >;
  /** Exposes the scroll container element (imperative scrollTop resets). */
  scrollElRef?: React.MutableRefObject<HTMLDivElement | null>;
  /** Scroll container classes (size/position/padding-x). */
  className?: string;
  /** Box of the scroller (a top offset that starts it under a fixed bar). */
  style?: CSSProperties;
  onScroll?: (e: React.UIEvent<HTMLElement>) => void;
}

/** Virtualized scroll list with optional infinite load-more. Owns its scroll container. */
export default function VirtualList<T>({
  items,
  renderItem,
  estimateSize,
  gap = 0,
  paddingStart = 0,
  paddingEnd = 0,
  overscan = 4,
  getItemKey,
  anchor = "start",
  onAtEndChange,
  onLoadMore,
  loadMoreAt = "end",
  hasMore = false,
  loading = false,
  loader,
  empty,
  scrollToIndexRef,
  scrollToEndRef,
  scrollElRef,
  className,
  style,
  onScroll,
}: VirtualListProps<T>) {
  "use no memo";
  const scrollRef = useRef<HTMLDivElement>(null);
  const endAnchored = anchor === "end";
  const loaderRows = onLoadMore && hasMore ? 1 : 0;
  const loaderFirst = loaderRows > 0 && loadMoreAt === "start";
  const count = items.length + loaderRows;
  // Row index → item index (the loader row takes no item)
  const itemAt = (index: number) => (loaderFirst ? index - 1 : index);
  const isLoaderRow = (index: number) =>
    loaderFirst ? index === 0 : index >= items.length;
  const keyOf = (i: number) => getItemKey?.(items[i], i) ?? i;

  // Bottom pin: on until the viewer scrolls away from the end (anchor="end")
  const pinnedRef = useRef(endAnchored);
  const atEndRef = useRef(true);
  // Page request bookkeeping: one request per item count, first key kept for the prepend fix
  const requestedLenRef = useRef(-1);
  const prevFirstKeyRef = useRef<string | number | null>(null);
  // Mount renders only the rows in view; overscan rows follow after the first frame
  const warm = useAfterFirstFrame();

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Virtual is not memo-safe; the lint ignores the "use no memo" opt-out
  const virtualizer = useVirtualizer({
    count,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => estimateSize * uPx(),
    overscan: warm ? overscan : 0,
    initialRect: { width: SCREEN_W * uPx(), height: SCREEN_H * uPx() },
    measureElement: measureRowLazily,
    gap: gap * uPx(),
    paddingStart: paddingStart * uPx(),
    paddingEnd: paddingEnd * uPx(),
    anchorTo: anchor,
    scrollEndThreshold: END_THRESHOLD_PX,
    getItemKey: (index) =>
      isLoaderRow(index) ? "__loader" : keyOf(itemAt(index)),
  });

  const virtualItems = virtualizer.getVirtualItems();
  const lastIndex = virtualItems[virtualItems.length - 1]?.index ?? -1;
  const totalSize = virtualizer.getTotalSize();

  const requestMore = () => {
    if (
      !onLoadMore ||
      !hasMore ||
      loading ||
      requestedLenRef.current === items.length
    )
      return;
    requestedLenRef.current = items.length;
    if (loaderFirst)
      prevFirstKeyRef.current = items.length > 0 ? keyOf(0) : null;
    onLoadMore();
  };

  const setAtEnd = (atEnd: boolean) => {
    if (atEndRef.current === atEnd) return;
    atEndRef.current = atEnd;
    onAtEndChange?.(atEnd);
  };

  // A finished (or failed) page fetch frees the next request
  useEffect(() => {
    if (!loading) requestedLenRef.current = -1;
  }, [loading]);

  useEffect(() => {
    if (!scrollToIndexRef) return;
    scrollToIndexRef.current = (index) =>
      virtualizer.scrollToIndex(index + (loaderFirst ? 1 : 0), {
        align: "start",
      });
    return () => {
      scrollToIndexRef.current = null;
    };
  }, [scrollToIndexRef, virtualizer, loaderFirst]);

  useEffect(() => {
    if (!scrollToEndRef) return;
    scrollToEndRef.current = (behavior = "auto") => {
      pinnedRef.current = true;
      virtualizer.scrollToEnd({ behavior });
    };
    return () => {
      scrollToEndRef.current = null;
    };
  }, [scrollToEndRef, virtualizer]);

  // Pinned bottom: every content change (first page, appended rows, rows
  // measuring taller than their estimate) lands the viewer back on the end
  useLayoutEffect(() => {
    if (!endAnchored || !pinnedRef.current || count === 0) return;
    virtualizer.scrollToEnd();
    setAtEnd(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endAnchored, count, totalSize, virtualizer]);

  // Older page landed while the loader row itself was the scroll anchor (viewer at
  // the very top): jump to the row that was first before, so the list does not
  // stay parked on the loader and request the next page again
  useLayoutEffect(() => {
    const prevKey = prevFirstKeyRef.current;
    if (!loaderFirst || prevKey === null) return;
    prevFirstKeyRef.current = null;
    const el = scrollRef.current;
    if (!el || el.scrollTop > paddingStart * uPx() + estimateSize * uPx())
      return;
    const index = items.findIndex((_, i) => keyOf(i) === prevKey);
    if (index > 0) virtualizer.scrollToIndex(index + 1, { align: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  // End loader: visible → fetch. Start loader: only when the page is shorter than
  // the viewport (nothing to scroll); otherwise scrolling drives it
  useEffect(() => {
    if (!onLoadMore || !hasMore || loading) return;
    const el = scrollRef.current;
    if (loaderFirst) {
      if (el && el.scrollHeight <= el.clientHeight + 1) requestMore();
    } else if (lastIndex >= items.length) {
      requestMore();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastIndex, items.length, hasMore, loading, totalSize]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    onScroll?.(e);
    const el = e.currentTarget;
    if (endAnchored) {
      const atEnd =
        el.scrollHeight - el.clientHeight - el.scrollTop <= END_THRESHOLD_PX;
      pinnedRef.current = atEnd;
      setAtEnd(atEnd);
    }
    if (loaderFirst && el.scrollTop < el.clientHeight * 1.5) requestMore();
  };

  return (
    <div
      ref={(el) => {
        scrollRef.current = el;
        if (scrollElRef) scrollElRef.current = el;
      }}
      onScroll={handleScroll}
      className={cn("overflow-y-auto [&::-webkit-scrollbar]:hidden", className)}
      style={style}
    >
      {items.length === 0 && !hasMore && !loading ? (
        empty
      ) : (
        <div className="relative w-full" style={{ height: totalSize }}>
          {virtualItems.map((row) => (
            <div
              key={row.key}
              data-index={row.index}
              ref={virtualizer.measureElement}
              className="absolute left-0 top-0 w-full"
              // Whole-pixel offsets — fractional translateY makes text render jagged in the old CEF
              style={{ transform: `translateY(${Math.round(row.start)}px)` }}
            >
              {isLoaderRow(row.index) ? (
                (loader ?? (
                  <div className="flex justify-center py-[calc(var(--u)*14)]">
                    <span
                      className="size-[calc(var(--u)*18)] animate-spin rounded-full border-[calc(var(--u)*2)]"
                      style={{
                        borderColor: "rgba(128,128,128,0.25)",
                        borderTopColor: "rgba(128,128,128,0.8)",
                      }}
                    />
                  </div>
                ))
              ) : (
                <Row
                  item={items[itemAt(row.index)]}
                  index={itemAt(row.index)}
                  render={renderItem}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
