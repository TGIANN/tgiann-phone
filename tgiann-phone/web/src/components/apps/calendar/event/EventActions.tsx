import type { ReactNode } from "react";
import { Check, Pencil, Trash2 } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useCalendarTheme } from "@/components/apps/calendar/calendarTheme";
import type { useEventActions } from "@/components/apps/calendar/event/useEventActions";

interface ActionButtonProps {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  bg: string;
  color: string;
  disabled?: boolean;
}

function ActionButton({ icon, label, onPress, bg, color, disabled }: ActionButtonProps) {
  const t = useCalendarTheme();
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      className="flex h-[calc(var(--u)*48)] min-w-0 flex-1 cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full text-[calc(var(--u)*15)] font-semibold outline-none transition duration-150 hover:brightness-110 active:scale-97 disabled:cursor-default disabled:opacity-50"
      style={{ background: bg, color, outlineColor: t.accent }}
    >
      {icon}
      <span className="truncate">{label}</span>
    </button>
  );
}

/** Approve (admin, pending public), Edit (own personal) and Delete buttons under the event. */
export default function EventActions({ actions }: { actions: ReturnType<typeof useEventActions> }) {
  const t = useCalendarTheme();
  const lang = useLang();
  const icon = "size-[calc(var(--u)*18)] shrink-0";
  if (!actions.canApprove && !actions.canEdit && !actions.canDelete) return null;

  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)]">
      {actions.canApprove && (
        <ActionButton icon={<Check strokeWidth={2} className={icon} />} label={lang("UI_CAL_APPROVE")} onPress={actions.approve} bg={t.success} color="#ffffff" disabled={actions.busy} />
      )}
      <div className="flex gap-[calc(var(--u)*10)]">
        {actions.canEdit && <ActionButton icon={<Pencil strokeWidth={1.8} className={icon} />} label={lang("UI_CAL_EDIT")} onPress={actions.edit} bg={t.accent} color={t.onAccent} disabled={actions.busy} />}
        {actions.canDelete && (
          <ActionButton icon={<Trash2 strokeWidth={1.8} className={icon} />} label={lang("UI_CAL_DELETE")} onPress={actions.askDelete} bg={t.card} color={t.danger} disabled={actions.busy} />
        )}
      </div>
    </div>
  );
}
