import { useCallback, useEffect, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { Mic } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { appendVoice, setVoiceData, type VoiceMemo, type VoicePayload } from "@/store/voiceSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { formatVoiceDate, formatVoiceDuration } from "@/components/apps/voice/voiceUtils";
import { MOCK_VOICE_LIST } from "@/dev/mockNui";
import PickSheet from "@/components/chat/PickSheet";

interface VoicePickSheetProps {
  open: boolean;
  onClose: () => void;
  onPick: (memo: VoiceMemo) => void;
}

/** Share a recording from the Voice Recorder app. */
export default function VoicePickSheet({ open, onClose, onPick }: VoicePickSheetProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const memos = useAppSelector((s) => s.voice.memos);
  const loaded = useAppSelector((s) => s.voice.loaded);
  const hasMore = useAppSelector((s) => s.voice.hasMore);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!open || loaded) return;
    fetchNui<VoicePayload>("voiceList", { offset: 0 }, { mockData: MOCK_VOICE_LIST, mockDelay: 250 })
      .then((data) => dispatch(setVoiceData(data)))
      .catch(() => {});
  }, [open, loaded, dispatch]);

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await fetchNui<VoicePayload>("voiceList", { offset: memos.length }, { mockData: { memos: [], hasMore: false }, mockDelay: 250 });
      dispatch(appendVoice(data));
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, memos.length, dispatch]);

  return (
    <PickSheet
      open={open}
      title={lang("UI_MSG_PICK_VOICE")}
      items={memos}
      getItemKey={(m) => m.id}
      estimateSize={64}
      emptyText={lang("UI_MSG_NO_VOICE")}
      onClose={onClose}
      onLoadMore={loadMore}
      hasMore={hasMore}
      loading={loadingMore || !loaded}
      renderItem={(memo) => (
        <button
          onClick={() => onPick(memo)}
          className="flex h-[calc(var(--u)*64)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] transition duration-150 active:opacity-60"
        >
          <span className="flex size-[calc(var(--u)*44)] shrink-0 items-center justify-center rounded-[calc(var(--u)*12)]" style={{ background: t.bg, color: "#fd5068" }}>
            <Mic className="w-[calc(var(--u)*20)]" strokeWidth={1.8} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col items-start">
            <span className="w-full truncate text-left text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
              {memo.name}
            </span>
            <span className="w-full truncate text-left text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] tabular-nums" style={{ color: t.muted }}>
              {formatVoiceDuration(memo.duration)} · {formatVoiceDate(memo.createdAt)}
            </span>
          </span>
        </button>
      )}
    />
  );
}
