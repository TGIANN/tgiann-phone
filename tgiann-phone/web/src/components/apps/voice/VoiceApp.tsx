import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  addVoiceFolder,
  appendVoice,
  assignMemosToFolder,
  patchMemo,
  removeMemos,
  removeVoiceFolder,
  setRecorderOpen,
  setVoiceData,
  type VoiceFolder,
  type VoiceMemo,
  type VoicePayload,
} from "@/store/voiceSlice";
import { addNotification } from "@/store/notifSlice";
import type { PhoneContact } from "@/types/phone";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { sendChat } from "@/lib/chatSend";
import { stopVoice } from "@/lib/voicePlayer";
import { startVoiceRecording } from "@/lib/voiceRecorder";
import { MOCK_CHAT_SEND, MOCK_VOICE_FOLDER_CREATE, MOCK_VOICE_LIST } from "@/dev/mockNui";
import ContactPickSheet from "@/components/chat/ContactPickSheet";
import VoiceHeader, { type VoiceHeaderMode } from "@/components/apps/voice/VoiceHeader";
import { VoiceFolderFilter, VoiceMoreMenu } from "@/components/apps/voice/VoiceMenus";
import VoiceList from "@/components/apps/voice/VoiceList";
import VoiceRowMenu from "@/components/apps/voice/VoiceRowMenu";
import VoiceBottomBar from "@/components/apps/voice/VoiceBottomBar";
import VoiceDialogs, { type VoiceDialog } from "@/components/apps/voice/VoiceDialogs";
import VoiceRecordView from "@/components/apps/voice/VoiceRecordView";
import NavStack from "@/components/nav/NavStack";

/** Voice Recorder: list of memos with folders, search and selection; the
 *  capture screen slides over it. Recording keeps going when the app closes. */
export default function VoiceApp() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const memos = useAppSelector((s) => s.voice.memos);
  const folders = useAppSelector((s) => s.voice.folders);
  const loaded = useAppSelector((s) => s.voice.loaded);
  const hasMore = useAppSelector((s) => s.voice.hasMore);
  const saving = useAppSelector((s) => s.voice.saving);
  const recording = useAppSelector((s) => s.voice.recordingSince !== null);
  const recorderOpen = useAppSelector((s) => s.voice.recorderOpen);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [folderId, setFolderId] = useState<number | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [dialog, setDialog] = useState<VoiceDialog>(null);
  /** Recordings waiting for a contact to be sent to (selection or one card). */
  const [shareIds, setShareIds] = useState<number[] | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [debouncedSearch] = useDebouncedValue(search, { wait: 250 });
  const folder = folderId !== null ? folders.find((f) => f.id === folderId) : undefined;

  useEffect(() => {
    if (loaded) return;
    fetchNui<VoicePayload>("voiceList", { offset: 0 }, { mockData: MOCK_VOICE_LIST, mockDelay: 300 })
      .then((data) => dispatch(setVoiceData(data)))
      .catch(() => {});
  }, [loaded, dispatch]);

  // Leaving the app silences playback
  useEffect(() => () => stopVoice(), []);

  const loadMore = useCallback(() => {
    if (loadingMore) return;
    setLoadingMore(true);
    fetchNui<VoicePayload>("voiceList", { offset: memos.length }, { mockData: { memos: [], hasMore: false }, mockDelay: 300 })
      .then((data) => dispatch(appendVoice(data)))
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }, [loadingMore, memos.length, dispatch]);

  const visible = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return memos.filter((memo) => (folderId === null || memo.folderId === folderId) && (!query || memo.name.toLowerCase().includes(query)));
  }, [memos, folderId, debouncedSearch]);

  const exitSelection = () => {
    setSelecting(false);
    setSelected([]);
  };

  const startSelection = (memo?: VoiceMemo) => {
    stopVoice();
    setSelecting(true);
    setSelected(memo ? [memo.id] : []);
  };

  const toggle = (memo: VoiceMemo) => setSelected((prev) => (prev.includes(memo.id) ? prev.filter((id) => id !== memo.id) : [...prev, memo.id]));

  const allSelected = visible.length > 0 && visible.every((m) => selected.includes(m.id));

  const rename = (memo: VoiceMemo, name: string) => {
    fetchNui("voiceRename", { id: memo.id, name }, { mockData: true }).catch(() => {});
    dispatch(patchMemo({ id: memo.id, changes: { name } }));
    setDialog(null);
    exitSelection();
  };

  const remove = (ids: number[]) => {
    fetchNui("voiceDelete", { ids }, { mockData: true }).catch(() => {});
    dispatch(removeMemos(ids));
    setDialog(null);
    exitSelection();
  };

  const move = (ids: number[], target: number | null) => {
    fetchNui("voiceSetFolder", { ids, folderId: target }, { mockData: true }).catch(() => {});
    dispatch(assignMemosToFolder({ ids, folderId: target }));
    exitSelection();
  };

  const createFolder = async (name: string) => {
    setDialog(null);
    const created = await fetchNui<VoiceFolder | null>("voiceFolderCreate", { name }, { mockData: MOCK_VOICE_FOLDER_CREATE, mockDelay: 200 });
    if (created?.id) dispatch(addVoiceFolder({ ...created, name: created.name || name }));
  };

  const deleteFolder = (target: VoiceFolder) => {
    fetchNui("voiceFolderDelete", { id: target.id }, { mockData: true }).catch(() => {});
    dispatch(removeVoiceFolder(target.id));
    setDialog(null);
    setFolderId(null);
  };

  const share = async (contact: PhoneContact) => {
    const picked = memos.filter((m) => shareIds?.includes(m.id));
    setShareIds(null);
    exitSelection();
    for (const memo of picked) {
      await sendChat("sms", { to: contact.number, attachment: { type: "voice", name: memo.name, url: memo.url, duration: memo.duration } }, MOCK_CHAT_SEND);
    }
    dispatch(addNotification({ app: "messages", title: contact.name, message: lang("UI_VR_SHARED"), avatarUrl: contact.avatarUrl ?? "" }));
  };

  const mode: VoiceHeaderMode = selecting ? "select" : searchOpen ? "search" : "normal";
  const emptyText = debouncedSearch.trim() ? lang("UI_VR_NO_RESULTS") : folderId !== null ? lang("UI_VR_FOLDER_EMPTY") : lang("UI_VR_EMPTY");

  return (
    <div className="absolute inset-0 overflow-hidden transition-colors duration-200" style={{ background: t.bg }}>
      <NavStack modal={recorderOpen ? <VoiceRecordView onClose={() => dispatch(setRecorderOpen(false))} /> : null} modalKey="voice-recorder" modalBg={t.bg}>
      <VoiceHeader
        mode={mode}
        count={memos.length}
        saving={saving}
        search={search}
        onSearch={setSearch}
        onOpenSearch={() => setSearchOpen(true)}
        onCloseSearch={() => {
          setSearchOpen(false);
          setSearch("");
        }}
        selectedCount={selected.length}
        allSelected={allSelected}
        onCancelSelect={exitSelection}
        onToggleAll={() => setSelected(allSelected ? [] : visible.map((m) => m.id))}
        moreMenu={<VoiceMoreMenu folder={folder} onSelect={() => startSelection()} onNewFolder={() => setDialog({ type: "newFolder" })} onDeleteFolder={() => folder && setDialog({ type: "deleteFolder", folder })} />}
      />

      <div className="absolute left-[calc(var(--u)*16)] top-[calc(var(--u)*144)] z-20">
        <VoiceFolderFilter folders={folders} folderId={folderId} onChange={setFolderId} />
      </div>

      <VoiceList
        memos={visible}
        selecting={selecting}
        selected={selected}
        onPress={(memo) => selecting && toggle(memo)}
        onLongPress={startSelection}
        emptyText={emptyText}
        emptySub={!debouncedSearch.trim() && folderId === null ? lang("UI_VR_EMPTY_SUB") : undefined}
        onLoadMore={loadMore}
        hasMore={hasMore && !debouncedSearch.trim()}
        loading={loadingMore || !loaded}
        renderMenu={(memo) => (
          <VoiceRowMenu
            memo={memo}
            folders={folders}
            onRename={(m) => setDialog({ type: "rename", memo: m })}
            onShare={(m) => setShareIds([m.id])}
            onMove={(m, target) => move([m.id], target)}
            onDelete={(m) => setDialog({ type: "delete", ids: [m.id] })}
          />
        )}
      />

      <VoiceBottomBar
        selecting={selecting}
        selectedCount={selected.length}
        folders={folders}
        recording={recording}
        onRecord={() => {
          stopVoice();
          dispatch(setRecorderOpen(true));
          if (!recording) void startVoiceRecording();
        }}
        onShare={() => setShareIds(selected)}
        onMove={(target) => move(selected, target)}
        onRename={() => {
          const memo = memos.find((m) => m.id === selected[0]);
          if (memo) setDialog({ type: "rename", memo });
        }}
        onDelete={() => setDialog({ type: "delete", ids: selected })}
      />

      </NavStack>

      <VoiceDialogs dialog={dialog} onClose={() => setDialog(null)} onRename={rename} onCreateFolder={(name) => void createFolder(name)} onDelete={remove} onDeleteFolder={deleteFolder} />

      <ContactPickSheet open={shareIds !== null} title={lang("UI_VR_SHARE_WITH")} onClose={() => setShareIds(null)} onPick={(contact) => void share(contact)} />
    </div>
  );
}
