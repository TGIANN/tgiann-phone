import type { ShareRequest } from "@/types/maps";
import { useLang } from "@/hooks/useLang";
import Avatar from "@/components/Avatar";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { usePersonIdentity } from "@/components/apps/maps/find/usePersonIdentity";
import { timeAgo } from "@/components/apps/maps/find/findFormat";

interface RequestRowProps {
  request: ShareRequest;
  now: number;
  highlight: boolean;
  onAccept: (request: ShareRequest) => void;
  onDecline: (request: ShareRequest) => void;
}

/** Incoming "wants to see your location" with Decline / Accept (accept asks for a duration). */
export default function RequestRow({ request, now, highlight, onAccept, onDecline }: RequestRowProps) {
  const t = useFindTheme();
  const lang = useLang();
  const person = usePersonIdentity(request.number, request.name, request.avatarUrl);

  return (
    <div
      className="rounded-[calc(var(--u)*18)] p-[calc(var(--u)*12)] transition-shadow duration-300"
      style={{ background: t.card, boxShadow: highlight ? `0 0 0 calc(var(--u)*2) ${t.accent}` : undefined }}
    >
      <div className="flex items-center gap-[calc(var(--u)*10)]">
        <Avatar src={person.avatarUrl} name={person.name} initialSize={16} className="size-[calc(var(--u)*38)] shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" style={{ color: t.text }}>
            {person.name}
          </span>
          <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
            {lang("UI_MAPS_REQUEST_ROW")}
          </span>
        </div>
        <span className="shrink-0 text-[calc(var(--u)*12)]" style={{ color: t.muted }}>
          {timeAgo(request.time, lang, now)}
        </span>
      </div>
      <div className="mt-[calc(var(--u)*10)] flex gap-[calc(var(--u)*8)]">
        <button
          type="button"
          onClick={() => onDecline(request)}
          className="h-[calc(var(--u)*36)] flex-1 cursor-pointer rounded-full text-[calc(var(--u)*14)] font-semibold outline-none transition duration-150 hover:brightness-110 active:scale-97"
          style={{ background: t.chip, color: t.text }}
        >
          {lang("UI_NOTIF_DECLINE")}
        </button>
        <button
          type="button"
          onClick={() => onAccept(request)}
          className="h-[calc(var(--u)*36)] flex-1 cursor-pointer rounded-full text-[calc(var(--u)*14)] font-semibold text-white outline-none transition duration-150 hover:brightness-110 active:scale-97"
          style={{ background: t.accent }}
        >
          {lang("UI_NOTIF_ACCEPT")}
        </button>
      </div>
    </div>
  );
}
