import { useCallback, useEffect, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { ArrowDownRight, ArrowUpLeft, Ban, CircleAlert, CircleCheck, Loader2, MessageCircle, MoreVertical, Pause, Phone, Play, UserPlus, Video, type LucideIcon } from "lucide-react";
import type { CallsRecentResult, PhoneCallLog } from "@/types/phone";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setCallDetailNumber, setNumberBlocked } from "@/store/callsSlice";
import { openContactEditorWith } from "@/store/contactsSlice";
import { openApp } from "@/store/phoneSlice";
import { openDraft } from "@/store/chatSlice";
import { CHAT_SCREENS } from "@/lib/chatApps";
import { useLang } from "@/hooks/useLang";
import { useDisplayName, useIsKnownNumber } from "@/hooks/useContactName";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { formatLogDateTime, formatPhoneNumber } from "@/lib/format";
import { startCall } from "@/lib/call";
import { useVoicePlayer } from "@/hooks/useVoicePlayer";
import { seekVoice, toggleVoice } from "@/lib/voicePlayer";
import { MOCK_CALLS_WITH } from "@/dev/mockNui";
import Avatar from "@/components/Avatar";
import GlassButton from "@/components/GlassButton";
import VirtualList from "@/components/VirtualList";
import VoiceProgress from "@/components/apps/voice/VoiceProgress";
import { useCallAvatar } from "@/components/call/useCallInfo";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import BackChevron from "@/components/BackChevron";

const RED = "#ff453a";

const DIRECTION_ICONS: Record<PhoneCallLog["direction"], { icon: LucideIcon; red?: boolean }> = {
  incoming: { icon: ArrowDownRight },
  outgoing: { icon: ArrowUpLeft },
  missed: { icon: ArrowDownRight, red: true },
  blocked: { icon: Ban, red: true },
};

type Row = { kind: "header" } | { kind: "empty" } | { kind: "call"; entry: PhoneCallLog; divider: boolean };

function LogRow({ entry, divider }: { entry: PhoneCallLog; divider: boolean }) {
  const t = useSettingsTheme();
  const lang = useLang();
  const dir = DIRECTION_ICONS[entry.direction];
  const DirIcon = dir.icon;
  const key = `call:${entry.id}`;
  const player = useVoicePlayer(key);
  const durationMs = (entry.duration ?? 0) * 1000;
  const detail =
    entry.direction === "missed"
      ? lang("UI_CT_LOG_MISSED_RANG").replace("%s", String(entry.duration ?? 0))
      : entry.direction === "blocked" || entry.duration === undefined
        ? `${lang(entry.direction === "incoming" ? "UI_CT_LOG_INCOMING" : "UI_CT_LOG_OUTGOING")} (${lang("UI_CT_LOG_NOT_CONNECTED")})`
        : `${lang(entry.direction === "incoming" ? "UI_CT_LOG_INCOMING" : "UI_CT_LOG_OUTGOING")} ${entry.duration} s`;

  return (
    <div className="relative py-[calc(var(--u)*10)]">
      <div className="flex items-center gap-[calc(var(--u)*8)]">
        <DirIcon className="w-[calc(var(--u)*16)] shrink-0" strokeWidth={2} style={{ color: dir.red ? RED : t.text }} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.text }}>
            {formatLogDateTime(entry.time)}
          </span>
          <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: "#6b7280" }}>
            {detail}
          </span>
        </div>
        {entry.recordingUrl && (
          <button
            onClick={() => void toggleVoice(key, entry.recordingUrl ?? "", durationMs)}
            className="flex size-[calc(var(--u)*32)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-110 active:scale-92"
            style={{ background: t.text, color: t.card }}
          >
            {player.status === "loading" ? (
              <Loader2 className="w-[calc(var(--u)*14)] animate-spin" strokeWidth={2.4} />
            ) : player.status === "playing" ? (
              <Pause className="w-[calc(var(--u)*13)] fill-current" strokeWidth={0} />
            ) : (
              <Play className="ml-[calc(var(--u)*2)] w-[calc(var(--u)*13)] fill-current" strokeWidth={0} />
            )}
          </button>
        )}
      </div>
      {player.status !== "idle" && (
        <div className="mt-[calc(var(--u)*8)] pl-[calc(var(--u)*24)]">
          <VoiceProgress positionMs={player.positionMs} durationMs={player.durationMs || durationMs} onSeek={seekVoice} />
        </div>
      )}
      {divider && <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*24)] right-0 h-px" style={{ background: t.divider }} />}
    </div>
  );
}

/** Everything about one number: identity, quick actions and the full call history (paged).
 *  The number comes as a prop so the exit animation still has it after the store clears. */
export default function CallDetail({ number }: { number: string }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const name = useDisplayName(number);
  const known = useIsKnownNumber(number);
  const avatar = useCallAvatar(number);
  const blocked = useAppSelector((s) => s.calls.blocked.includes(number));
  const videoCalls = useAppSelector((s) => s.phone.videoCalls.active);
  const [calls, setCalls] = useState<PhoneCallLog[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchNui<CallsRecentResult>("callsWith", { number, offset: 0 }, { mockData: MOCK_CALLS_WITH, mockDelay: 250 })
      .then((res) => {
        if (!alive) return;
        setCalls(res?.ok ? (res.calls ?? []) : []);
        setHasMore(res?.hasMore === true);
        setLoaded(true);
      })
      .catch(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [number]);

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetchNui<CallsRecentResult>("callsWith", { number, offset: calls.length }, { mockData: { ok: true, calls: [], hasMore: false }, mockDelay: 250 });
      if (res?.ok) {
        setCalls((prev) => [...prev, ...(res.calls ?? []).filter((c) => !prev.some((p) => p.id === c.id))]);
        setHasMore(res.hasMore === true);
      }
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, number, calls.length]);

  const close = () => dispatch(setCallDetailNumber(null));
  const message = () => {
    dispatch(openDraft({ app: "sms", address: number }));
    dispatch(openApp(CHAT_SCREENS.sms));
  };
  const addContact = () => {
    dispatch(openContactEditorWith({ name: "", number }));
    close();
  };
  const toggleBlock = () => {
    dispatch(setNumberBlocked({ number, blocked: !blocked }));
    fetchNui("callBlock", { number, blocked: !blocked }, { mockData: true }).catch(() => {});
  };

  const cardBg = dark ? "#1f2228" : "#ffffff";
  const cardShadow = "0 calc(var(--u)*4) calc(var(--u)*12) rgba(0,0,0,0.04)";
  const actionCard = (icon: LucideIcon, label: string, onPress?: () => void) => {
    const Icon = icon;
    return (
      <button
        onClick={onPress}
        disabled={!onPress}
        className="flex h-[calc(var(--u)*70)] flex-1 cursor-pointer flex-col items-center justify-center gap-[calc(var(--u)*2)] rounded-[calc(var(--u)*12)] transition duration-150 hover:brightness-105 active:scale-97 disabled:cursor-default disabled:opacity-60"
        style={{ background: cardBg, boxShadow: cardShadow, color: t.text }}
      >
        <Icon className="w-[calc(var(--u)*22)]" fill="currentColor" strokeWidth={0} />
        <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: onPress ? t.text : t.muted }}>
          {label}
        </span>
      </button>
    );
  };

  const rows: Row[] = [{ kind: "header" }, ...(loaded && calls.length === 0 ? [{ kind: "empty" } as Row] : calls.map<Row>((entry, i) => ({ kind: "call", entry, divider: i < calls.length - 1 })))];

  const renderRow = (row: Row) => {
    if (row.kind === "header") {
      return (
        <div className="flex flex-col pb-[calc(var(--u)*8)]">
          <div className="flex flex-col items-center gap-[calc(var(--u)*8)] pt-[calc(var(--u)*8)]">
            <Avatar src={avatar} name={name} initialSize={30} className="size-[calc(var(--u)*84)]" />
            <p className="max-w-full truncate text-[calc(var(--u)*22)] leading-[calc(var(--u)*28)] font-semibold" style={{ color: t.text }}>
              {name}
            </p>
            {known && (
              <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
                {formatPhoneNumber(number)}
              </p>
            )}
            {blocked && (
              <span className="rounded-full bg-[rgba(255,69,58,0.12)] px-[calc(var(--u)*10)] py-[calc(var(--u)*3)] text-[calc(var(--u)*12)] font-medium text-[#ff453a]">{lang("UI_CT_BLOCKED")}</span>
            )}
          </div>
          <div className="flex gap-[calc(var(--u)*8)] pt-[calc(var(--u)*20)]">
            {actionCard(Phone, lang("UI_CALL"), () => void startCall(number))}
            {actionCard(MessageCircle, lang("UI_CT_ACT_MESSAGE"), message)}
            {actionCard(Video, lang("UI_CT_ACT_VIDEO"), videoCalls ? () => void startCall(number, true) : undefined)}
          </div>
          <p className="pt-[calc(var(--u)*20)] pb-[calc(var(--u)*4)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.text }}>
            {lang("UI_CALL_HISTORY")}
          </p>
        </div>
      );
    }
    if (row.kind === "empty") {
      return (
        <p className="py-[calc(var(--u)*30)] text-center text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
          {lang("UI_CALL_HISTORY_EMPTY")}
        </p>
      );
    }
    return <LogRow entry={row.entry} divider={row.divider} />;
  };

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex h-[calc(var(--u)*44)] items-center justify-between">
        <GlassButton onPress={close} variant={dark ? "glass" : "white"}>
          <BackChevron />
        </GlassButton>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <span className="inline-flex">
              <GlassButton variant={dark ? "glass" : "white"}>
                <MoreVertical className="w-[calc(var(--u)*22)]" strokeWidth={2} />
              </GlassButton>
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {!known && (
              <DropdownMenuItem onSelect={addContact}>
                <UserPlus strokeWidth={1.9} />
                {lang("UI_CT_NEW")}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem danger={!blocked} onSelect={toggleBlock}>
              {blocked ? <CircleCheck strokeWidth={1.9} /> : <CircleAlert strokeWidth={1.9} />}
              {blocked ? lang("UI_CT_UNBLOCK") : lang("UI_CT_BLOCK")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <VirtualList
        items={rows}
        estimateSize={60}
        paddingStart={116}
        paddingEnd={110}
        getItemKey={(row) => (row.kind === "call" ? row.entry.id : row.kind)}
        onLoadMore={loadMore}
        hasMore={hasMore}
        loading={loadingMore || !loaded}
        renderItem={renderRow}
        className="absolute inset-0 px-[calc(var(--u)*16)]"
      />
    </div>
  );
}
