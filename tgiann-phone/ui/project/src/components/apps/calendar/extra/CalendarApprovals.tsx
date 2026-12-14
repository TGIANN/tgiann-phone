import { useState } from "react";
import { CalendarCheck2, CalendarOff } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import type { CalendarEvent } from "@/types/calendar";
import Dialog from "@/components/Dialog";
import { useCalendarBoot } from "@/components/apps/calendar/useCalendarData";
import ExtraScreen, { ExtraList } from "@/components/apps/calendar/extra/ExtraScreen";
import ApprovalRow, { APPROVAL_ROW_H } from "@/components/apps/calendar/extra/ApprovalRow";
import { approveEvent, deleteEvent, useExtraStore } from "@/components/apps/calendar/extra/extraStore";
import { reloadPending, useLoadPending, usePendingEvents } from "@/components/apps/calendar/extra/usePending";
import { Spinner, StateMessage } from "@/components/apps/calendar/extra/parts";

export default function CalendarApprovals() {
  const lang = useLang();
  const dispatch = useAppDispatch();
  const boot = useCalendarBoot();
  const pending = usePendingEvents(boot);
  const list = useExtraStore((s) => s.lists.approvals);
  const [busy, setBusy] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<CalendarEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  useLoadPending(boot, true);
  const admin = Boolean(boot?.isAdmin);

  const run = async (key: string, task: () => Promise<string | null>) => {
    setBusy((b) => [...b, key]);
    const err = await task();
    setBusy((b) => b.filter((k) => k !== key));
    if (err) setError(err);
  };

  const onDelete = () => {
    const ev = confirm;
    setConfirm(null);
    if (ev) run(ev.key, () => deleteEvent(dispatch, ev.key));
  };

  let content;
  if (!boot) content = <Spinner />;
  else if (!boot.eventsEnabled) content = <StateMessage icon={CalendarOff} title={lang("UI_CAL_PUBLIC_OFF_TITLE")} desc={lang("UI_CAL_PUBLIC_OFF_DESC")} />;
  else if (admin && pending.length === 0 && (!list || list.status === "loading")) content = <Spinner />;
  else
    content = (
      <ExtraList<CalendarEvent>
        items={pending}
        getItemKey={(ev) => ev.key}
        estimateSize={APPROVAL_ROW_H}
        gap={10}
        empty={
          list?.status === "error" ? (
            <StateMessage title={lang("UI_CAL_APPROVALS_EMPTY_TITLE")} desc={lang(list.error ?? "UI_CAL_ERR_FAILED")} onRetry={() => reloadPending(dispatch)} />
          ) : (
            <StateMessage icon={CalendarCheck2} title={lang("UI_CAL_APPROVALS_EMPTY_TITLE")} desc={lang(admin ? "UI_CAL_APPROVALS_EMPTY_ADMIN" : "UI_CAL_APPROVALS_EMPTY_DESC")} />
          )
        }
        renderItem={(ev) => (
          <ApprovalRow
            ev={ev}
            admin={admin}
            busy={busy.includes(ev.key)}
            onApprove={() => run(ev.key, () => approveEvent(dispatch, ev))}
            onDelete={() => setConfirm(ev)}
          />
        )}
      />
    );

  return (
    <ExtraScreen title={lang("UI_CAL_APPROVALS_TITLE")}>
      {content}
      <Dialog
        open={confirm !== null}
        theme="calendar"
        title={lang("UI_CAL_APPROVALS_DELETE_TITLE")}
        message={confirm ? lang("UI_CAL_APPROVALS_DELETE_DESC", confirm.title) : undefined}
        onClose={() => setConfirm(null)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setConfirm(null) },
          { label: lang("UI_DELETE"), onPress: onDelete, danger: true, bold: true },
        ]}
      />
      <Dialog
        open={error !== null}
        theme="calendar"
        title={lang("UI_CAL_ACTION_FAILED_TITLE")}
        message={error ? lang(error) : undefined}
        onClose={() => setError(null)}
        actions={[{ label: lang("UI_OK"), onPress: () => setError(null), bold: true }]}
      />
    </ExtraScreen>
  );
}
