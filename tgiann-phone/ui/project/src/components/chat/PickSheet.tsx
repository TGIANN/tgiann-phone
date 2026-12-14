import type { ReactNode } from "react";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";

interface PickSheetProps<T> {
  open: boolean;
  title: string;
  items: T[];
  getItemKey: (item: T) => string | number;
  renderItem: (item: T) => ReactNode;
  estimateSize: number;
  emptyText: string;
  onClose: () => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loading?: boolean;
  /** Extra row pinned under the title (a search box, a number field...). */
  header?: ReactNode;
  /** Height of that row in u units. */
  headerHeight?: number;
}

/** Bottom sheet with a title, a close button and a virtual list of things to pick
 *  (contacts, notes...). The caller renders the rows. */
export default function PickSheet<T>({ open, title, items, getItemKey, renderItem, estimateSize, emptyText, onClose, onLoadMore, hasMore, loading, header, headerHeight = 0 }: PickSheetProps<T>) {
  const t = useSettingsTheme();
  const top = SHEET_TITLE_H + (header ? headerHeight : 0);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      height={520}
      header={
        header ? (
          <div className="px-[calc(var(--u)*16)]" style={{ height: `calc(var(--u) * ${headerHeight})` }}>
            {header}
          </div>
        ) : undefined
      }
    >
      <VirtualList
        items={items}
        estimateSize={estimateSize}
        paddingStart={top + 4}
        paddingEnd={28}
        getItemKey={getItemKey}
        renderItem={renderItem}
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        loading={loading}
        empty={
          <p className="pt-[calc(var(--u)*180)] text-center text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
            {emptyText}
          </p>
        }
        className="absolute inset-0 px-[calc(var(--u)*16)]"
      />
    </Sheet>
  );
}
