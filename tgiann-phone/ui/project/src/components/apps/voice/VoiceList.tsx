import { useRef, type ReactNode } from "react";
import type { VoiceMemo } from "@/store/voiceSlice";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import VirtualList from "@/components/VirtualList";
import VoiceRow from "@/components/apps/voice/VoiceRow";

const LONG_PRESS_MS = 380;
/** First card top in the design (below the folder filter). */
const LIST_TOP = 178;
/** Bottom bar plus a card gap. */
const LIST_BOTTOM = 100;

interface VoiceListProps {
  memos: VoiceMemo[];
  selecting: boolean;
  selected: number[];
  onPress: (memo: VoiceMemo) => void;
  onLongPress: (memo: VoiceMemo) => void;
  emptyText: string;
  emptySub?: string;
  onLoadMore?: () => void;
  hasMore?: boolean;
  loading?: boolean;
  /** Per-card action menu (hidden in selection mode). */
  renderMenu?: (memo: VoiceMemo) => ReactNode;
}

/** Virtualized recording cards; holding a card starts selection mode. */
export default function VoiceList({ memos, selecting, selected, onPress, onLongPress, emptyText, emptySub, onLoadMore, hasMore, loading, renderMenu }: VoiceListProps) {
  const t = useSettingsTheme();
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

  const startPress = (memo: VoiceMemo) => {
    longPressed.current = false;
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      onLongPress(memo);
    }, LONG_PRESS_MS);
  };

  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };

  return (
    <VirtualList
      items={memos}
      estimateSize={68}
      gap={12}
      paddingStart={LIST_TOP}
      paddingEnd={LIST_BOTTOM}
      getItemKey={(memo) => memo.id}
      onLoadMore={onLoadMore}
      hasMore={hasMore}
      loading={loading}
      className="absolute inset-0 px-[calc(var(--u)*16)]"
      empty={
        <div className="flex flex-col items-center gap-[calc(var(--u)*6)] pt-[calc(var(--u)*324)] text-center">
          <p className="text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
            {emptyText}
          </p>
          {emptySub && (
            <p className="px-[calc(var(--u)*40)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
              {emptySub}
            </p>
          )}
        </div>
      }
      renderItem={(memo) => (
        <VoiceRow
          memo={memo}
          selecting={selecting}
          selected={selected.includes(memo.id)}
          onPress={() => {
            if (!longPressed.current) onPress(memo);
          }}
          onPointerDown={() => startPress(memo)}
          onPointerUp={cancelPress}
          menu={renderMenu?.(memo)}
        />
      )}
    />
  );
}
