import { useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import Dialog from "@/components/Dialog";
import Segmented from "@/components/common/Segmented";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { popCalendarView, pushCalendarView, selectCalendarDate, setCalendarMonth, upsertCalendarEvents } from "@/store/calendarSlice";
import type { CalendarEvent } from "@/types/calendar";
import { publishCalendarEvent, saveCalendarEvent } from "./editorApi";
import EditorHeader from "./EditorHeader";
import EditorNotice from "./EditorNotice";
import EditorSheets, { type PickerId } from "./EditorSheets";
import { editorVars, useEditorTokens } from "./editorTokens";
import PersonalForm from "./PersonalForm";
import PublicForm from "./PublicForm";
import { PrimaryButton } from "./SheetParts";
import { usePersonalDraft } from "./usePersonalDraft";
import { usePublicDraft } from "./usePublicDraft";
import { revealFirstError, useEditorKeys } from "./useEditorKeys";

type Mode = "personal" | "public";

/** Add / edit event screen (Figma 249:1771 / 249:1889). Reads its `{ name: "editor", key }` view from the calendar stack. */
export default function CalendarEditor() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const tk = useEditorTokens();
  const stack = useAppSelector((s) => s.calendar.stack);
  const [editKey] = useState(() => {
    const view = stack.findLast((v) => v.name === "editor");
    return view && view.name === "editor" ? view.key : null;
  });
  const editing = useAppSelector((s) => (editKey ? s.calendar.events[editKey] : undefined));
  const boot = useAppSelector((s) => s.calendar.boot);
  const selectedDate = useAppSelector((s) => s.calendar.selectedDate);
  const [presetDay] = useState(selectedDate);
  const [mode, setMode] = useState<Mode>("personal");
  const [picker, setPicker] = useState<PickerId | null>(null);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const personal = usePersonalDraft(editing?.source === "personal" ? editing : undefined, presetDay, boot);
  const pub = usePublicDraft(presetDay, boot);
  const edge = useScrollEdge();
  const scrollRef = useRef<HTMLDivElement>(null);

  const isNew = editKey === null;
  const showMode = isNew && Boolean(boot?.eventsEnabled);
  const publicMode = showMode && mode === "public";
  const close = () => dispatch(popCalendarView());

  const finish = (ev: CalendarEvent) => {
    dispatch(upsertCalendarEvents([ev]));
    dispatch(selectCalendarDate(ev.start));
    dispatch(setCalendarMonth(ev.start));
    dispatch(popCalendarView());
    if (isNew) dispatch(pushCalendarView({ name: "event", key: ev.key }));
  };

  const save = async () => {
    if (busy) return;
    const ok = publicMode ? pub.validate() : personal.validate();
    if (!ok) {
      requestAnimationFrame(() => revealFirstError(scrollRef.current));
      return;
    }
    setBusy(true);
    const res = publicMode ? await publishCalendarEvent(pub.payload()) : await saveCalendarEvent(personal.payload());
    setBusy(false);
    if (res?.ok && res.event) finish(res.event);
    else if (res?.ok && publicMode) close();
    else setServerError(res?.error ?? "UI_CAL_ERR_FAILED");
  };

  const onKeyDown = useEditorKeys(scrollRef, save);

  if (!isNew && (!editing || editing.source !== "personal")) {
    return <EditorNotice text={lang(editing ? "UI_CAL_ED_PUBLIC_READONLY" : "UI_CAL_ERR_NOT_FOUND")} onClose={close} />;
  }

  const primaryLabel = !isNew ? lang("UI_CAL_ED_SAVE_CHANGES") : publicMode ? lang(boot?.needApproval ? "UI_CAL_ED_SUBMIT_REVIEW" : "UI_CAL_ED_PUBLISH") : lang("UI_CAL_ED_NEW");
  const errorText = serverError ? lang(serverError) : "";

  return (
    <div className="absolute inset-0" style={{ ...editorVars(tk), background: tk.bg }}>
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={tk.bg} color={tk.text} />
      <EditorHeader title={lang(isNew ? "UI_CAL_ED_NEW" : "UI_CAL_ED_EDIT")} onClose={close} onSave={save} busy={busy} />
      <div
        ref={scrollRef}
        onScroll={edge.onScroll}
        onKeyDown={onKeyDown}
        className={cn(
          "absolute inset-0 overflow-y-auto px-[calc(var(--u)*16)] pb-[calc(var(--u)*140)] [&::-webkit-scrollbar]:hidden",
          showMode ? "pt-[calc(var(--u)*120)]" : "pt-[calc(var(--u)*136)]"
        )}
      >
        {showMode && (
          <Segmented
            value={mode}
            options={[
              { value: "personal", label: lang("UI_CAL_ED_MODE_PERSONAL") },
              { value: "public", label: lang("UI_CAL_ED_MODE_PUBLIC") },
            ]}
            onChange={setMode}
            theme={tk.segmented}
            className="mb-[calc(var(--u)*16)]"
          />
        )}
        {publicMode ? <PublicForm draft={pub} onPick={setPicker} needApproval={Boolean(boot?.needApproval)} /> : <PersonalForm draft={personal} onPick={setPicker} />}
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[calc(var(--u)*130)]" style={{ background: `linear-gradient(to bottom, ${tk.bgClear}, ${tk.bg} 45%)` }} />
      <div className="absolute inset-x-[calc(var(--u)*16)] bottom-[calc(var(--u)*48)]">
        <PrimaryButton label={primaryLabel} onPress={save} busy={busy} />
      </div>
      <EditorSheets picker={picker} onClose={() => setPicker(null)} personal={personal} pub={pub} />
      <Dialog
        open={serverError !== null}
        theme="calendar"
        title={lang("UI_CAL_ED_ERROR_TITLE")}
        message={errorText.startsWith("[") ? lang("UI_CAL_ERR_FAILED") : errorText}
        onClose={() => setServerError(null)}
        actions={[{ label: lang("UI_OK"), onPress: () => setServerError(null), bold: true }]}
      />
    </div>
  );
}
