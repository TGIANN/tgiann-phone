import { X } from "lucide-react";
import type { LocationShare } from "@/types/maps";
import { useLang } from "@/hooks/useLang";
import Avatar from "@/components/Avatar";
import IconButton from "@/components/common/IconButton";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { usePersonIdentity } from "@/components/apps/maps/find/usePersonIdentity";
import { expiryLabel } from "@/components/apps/maps/find/findFormat";

export const SHARE_ROW_H = 58;

/** Someone the viewer shares their location with, how long for, and a stop button. */
export default function ShareRow({ share, now, onStop }: { share: LocationShare; now: number; onStop: (share: LocationShare) => void }) {
  const t = useFindTheme();
  const lang = useLang();
  const person = usePersonIdentity(share.number, share.name, share.avatarUrl);

  return (
    <div className="flex items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*10)]" style={{ height: `calc(var(--u) * ${SHARE_ROW_H})` }}>
      <Avatar src={person.avatarUrl} name={person.name} initialSize={16} className="size-[calc(var(--u)*40)] shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" style={{ color: t.text }}>
          {person.name}
        </span>
        <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
          {expiryLabel(share.expiresAt, lang, now)}
        </span>
      </span>
      <IconButton label={lang("UI_MAPS_STOP_SHARING_WITH", person.name)} side="left" size={32} bg={t.chip} color={t.muted} onClick={() => onStop(share)}>
        <X className="w-[calc(var(--u)*16)]" strokeWidth={2.4} />
      </IconButton>
    </div>
  );
}
