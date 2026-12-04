import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { AnimatePresence, motion } from "motion/react";
import keypadSvg from "@/assets/phoneapp/keypad.svg?raw";
import type { CallEntry } from "@/store/callsSlice";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { appendRecents, appendVoicemails, setKeypadOpen, setRecents, setVoicemails } from "@/store/callsSlice";
import type { CallsRecentResult, PhoneVoicemail, VoicemailsResult } from "@/types/phone";
import { MOCK_CALLS_RECENT, MOCK_VOICEMAILS } from "@/dev/mockNui";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { formatPhoneNumber } from "@/lib/format";
import SvgIcon from "@/components/SvgIcon";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import VirtualList from "@/components/VirtualList";
import CallsHeader from "@/components/apps/phone/CallsHeader";
import CallRow from "@/components/apps/phone/CallRow";
import VoicemailRow from "@/components/apps/phone/VoicemailRow";
import KeypadSheet from "@/components/apps/phone/KeypadSheet";

type CallsRow =
  | { kind: "title" }
  | { kind: "empty" }
  | { kind: "call"; entry: CallEntry; divider: boolean }
  | { kind: "voicemail"; entry: PhoneVoicemail; divider: boolean };

/** Recents tab of the call app (Figma 273:4528): recents, missed, voicemail + the dial sheet. */
export default function CallsView() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const filter = useAppSelector((s) => s.calls.filter);
  const recents = useAppSelector((s) => s.calls.recents);
  const recentsLoaded = useAppSelector((s) => s.calls.recentsLoaded);
  const hasMoreRecents = useAppSelector((s) => s.calls.hasMoreRecents);
  const voicemails = useAppSelector((s) => s.calls.voicemails);
  const voicemailsLoaded = useAppSelector((s) => s.calls.voicemailsLoaded);
  const hasMoreVoicemails = useAppSelector((s) => s.calls.hasMoreVoicemails);
  const [loadingMore, setLoadingMore] = useState(false);
  const voicemailTab = filter === "voicemail";
  const keypadOpen = useAppSelector((s) => s.calls.keypadOpen);
  const keypadValue = useAppSelector((s) => s.calls.keypadValue);
  const scrollElRef = useRef<HTMLDivElement | null>(null);
  const edge = useScrollEdge(filter);

  useEffect(() => {
    if (scrollElRef.current) scrollElRef.current.scrollTop = 0;
  }, [filter]);

  useEffect(() => {
    if (recentsLoaded) return;
    fetchNui<CallsRecentResult>("callsRecent", { offset: 0 }, { mockData: MOCK_CALLS_RECENT, mockDelay: 250 })
      .then((res) => {
        if (res?.ok) dispatch(setRecents({ calls: res.calls ?? [], hasMore: res.hasMore === true, blocked: res.blocked }));
      })
      .catch(() => {});
  }, [recentsLoaded, dispatch]);

  useEffect(() => {
    if (!voicemailTab || voicemailsLoaded) return;
    fetchNui<VoicemailsResult>("voicemailsRecent", { offset: 0 }, { mockData: MOCK_VOICEMAILS, mockDelay: 250 })
      .then((res) => {
        if (res?.ok) dispatch(setVoicemails({ voicemails: res.voicemails ?? [], hasMore: res.hasMore === true }));
      })
      .catch(() => {});
  }, [voicemailTab, voicemailsLoaded, dispatch]);

  const loadMoreRecents = useCallback(async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetchNui<CallsRecentResult>("callsRecent", { offset: recents.length }, { mockData: { ok: true, calls: [], hasMore: false }, mockDelay: 250 });
      if (res?.ok) dispatch(appendRecents({ calls: res.calls ?? [], hasMore: res.hasMore === true }));
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, recents.length, dispatch]);

  const loadMoreVoicemails = useCallback(async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetchNui<VoicemailsResult>("voicemailsRecent", { offset: voicemails.length }, { mockData: { ok: true, voicemails: [], hasMore: false }, mockDelay: 250 });
      if (res?.ok) dispatch(appendVoicemails({ voicemails: res.voicemails ?? [], hasMore: res.hasMore === true }));
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, voicemails.length, dispatch]);

  const rows = useMemo<CallsRow[]>(() => {
    if (filter === "voicemail") {
      if (voicemails.length === 0) return [{ kind: "title" }, { kind: "empty" }];
      return [{ kind: "title" }, ...voicemails.map<CallsRow>((entry, i) => ({ kind: "voicemail", entry, divider: i < voicemails.length - 1 }))];
    }
    const entries = filter === "missed" ? recents.filter((c) => c.direction === "missed") : recents;
    if (entries.length === 0) return [{ kind: "title" }, { kind: "empty" }];
    return [
      { kind: "title" },
      ...entries.map<CallsRow>((entry, i) => ({ kind: "call", entry, divider: i < entries.length - 1 })),
    ];
  }, [filter, recents, voicemails]);

  const renderRow = (row: CallsRow) => {
    if (row.kind === "title") {
      return (
        <p className="pb-[calc(var(--u)*12)] text-[calc(var(--u)*18)] leading-[calc(var(--u)*25)] font-medium" style={{ color: dark ? "#6b7280" : "#111111" }}>
          {lang(voicemailTab ? "UI_CALLS_VOICEMAIL" : "UI_CALLS")}
        </p>
      );
    }
    if (row.kind === "empty") {
      return (
        <p className="pt-[calc(var(--u)*100)] text-center text-[calc(var(--u)*14)]" style={{ color: t.muted }}>
          {lang(voicemailTab ? "UI_VM_EMPTY" : "UI_CALLS_EMPTY")}
        </p>
      );
    }
    if (row.kind === "voicemail") return <VoicemailRow entry={row.entry} divider={row.divider} />;
    return <CallRow entry={row.entry} divider={row.divider} />;
  };

  return (
    <>
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} />
      <CallsHeader />
      <VirtualList
        items={rows}
        estimateSize={70}
        paddingStart={128}
        paddingEnd={100}
        onScroll={edge.onScroll}
        scrollElRef={scrollElRef}
        getItemKey={(row) => (row.kind === "call" ? row.entry.id : row.kind === "voicemail" ? `vm-${row.entry.id}` : row.kind)}
        onLoadMore={voicemailTab ? loadMoreVoicemails : filter === "all" ? loadMoreRecents : undefined}
        hasMore={voicemailTab ? hasMoreVoicemails : hasMoreRecents}
        loading={loadingMore || (voicemailTab ? !voicemailsLoaded : !recentsLoaded)}
        renderItem={renderRow}
        className="absolute inset-x-0 top-0 bottom-[calc(var(--u)*96)] px-[calc(var(--u)*16)]"
      />

      <AnimatePresence>
        {!keypadOpen && (
          <motion.button
            key="dialfab"
            {...anim.callFab}
            whileTap={{ scale: 0.92 }}
            onClick={() => dispatch(setKeypadOpen(true))}
            className="absolute right-[calc(var(--u)*16)] top-[calc(var(--u)*684)] z-10 flex size-[calc(var(--u)*48)] cursor-pointer items-center justify-center rounded-[calc(var(--u)*24)] bg-[#0089ff] text-white transition-[filter] duration-150 hover:brightness-110"
          >
            <SvgIcon svg={keypadSvg} className="h-[calc(var(--u)*19)] w-[calc(var(--u)*15.5)]" />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {keypadOpen && keypadValue.length > 0 && (
          <motion.div
            key="dialvalue"
            {...anim.fade}
            className="absolute inset-x-0 top-[calc(var(--u)*344)] z-10 flex justify-center"
          >
            <span
              className="max-w-[calc(var(--u)*340)] truncate rounded-full px-[calc(var(--u)*20)] py-[calc(var(--u)*8)] text-[calc(var(--u)*22)] leading-[calc(var(--u)*30)] font-semibold shadow-[0_calc(var(--u)*4)_calc(var(--u)*14)_rgba(0,0,0,0.12)]"
              style={{ background: t.card, color: t.text }}
            >
              {formatPhoneNumber(keypadValue)}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
      <KeypadSheet open={keypadOpen} />
    </>
  );
}
