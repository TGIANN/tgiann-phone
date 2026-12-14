import type { CSSProperties } from "react";
import { Check, Trash2 } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import type { CalendarEvent } from "@/types/calendar";
import { formatShortDate, formatTime } from "@/components/apps/calendar/calendarFormat";
import EventRow from "@/components/apps/calendar/extra/EventRow";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";

export const APPROVAL_ROW_H = 128;

interface ApprovalRowProps {
  ev: CalendarEvent;
  admin: boolean;
  busy: boolean;
  onApprove: () => void;
  onDelete: () => void;
}

const BUTTON =
  "flex h-[calc(var(--u)*36)] flex-1 cursor-pointer items-center justify-center gap-[calc(var(--u)*6)] rounded-full text-[calc(var(--u)*14)] font-semibold transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-85 active:scale-96 disabled:cursor-default disabled:opacity-40";

/** Pending public event with Delete and, for admins, Approve. */
export default function ApprovalRow({ ev, admin, busy, onApprove, onDelete }: ApprovalRowProps) {
  const t = useExtraTheme();
  const lang = useLang();
  const when = `${formatShortDate(ev.start)}, ${formatTime(ev.start)}`;
  return (
    <EventRow
      ev={ev}
      subtitle={ev.creatorName ? lang("UI_CAL_APPROVALS_BY", when, ev.creatorName) : when}
      footer={
        <div className="flex gap-[calc(var(--u)*8)] px-[calc(var(--u)*10)] pb-[calc(var(--u)*10)]">
          <button type="button" disabled={busy} onClick={onDelete} className={BUTTON} style={{ background: t.dangerSoft, color: t.danger, "--btn-ring": t.danger } as CSSProperties}>
            <Trash2 className="size-[calc(var(--u)*16)]" strokeWidth={2.2} />
            {lang("UI_DELETE")}
          </button>
          {admin && (
            <button type="button" disabled={busy} onClick={onApprove} className={BUTTON} style={{ background: t.accent, color: t.onAccent, "--btn-ring": t.accent } as CSSProperties}>
              <Check className="size-[calc(var(--u)*16)]" strokeWidth={2.4} />
              {lang("UI_CAL_APPROVALS_APPROVE")}
            </button>
          )}
        </div>
      }
    />
  );
}
