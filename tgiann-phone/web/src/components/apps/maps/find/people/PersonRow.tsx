import type { CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Avatar from "@/components/Avatar";
import type { PersonEntry } from "@/components/apps/maps/find/useFindPeople";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { usePersonIdentity } from "@/components/apps/maps/find/usePersonIdentity";
import { timeAgo } from "@/components/apps/maps/find/findFormat";
import { usePersonPlace } from "@/components/apps/maps/find/people/usePersonPlace";

export const PERSON_ROW_H = 64;

export default function PersonRow({ entry, now, onOpen }: { entry: PersonEntry; now: number; onOpen: (number: string) => void }) {
  const t = useFindTheme();
  const lang = useLang();
  const person = usePersonIdentity(entry.number, entry.serverName, entry.serverAvatar);
  const place = usePersonPlace(entry);
  const loc = entry.location;

  return (
    <button
      type="button"
      onClick={() => onOpen(entry.number)}
      className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] px-[calc(var(--u)*10)] text-left outline-none transition duration-150 hover:bg-[var(--row-hover)] active:scale-98"
      style={{ height: `calc(var(--u) * ${PERSON_ROW_H})`, "--row-hover": t.card } as CSSProperties}
    >
      <span className="relative shrink-0">
        <Avatar src={person.avatarUrl} name={person.name} initialSize={18} className="size-[calc(var(--u)*44)]" />
        {loc && (
          <span
            className="absolute -right-[calc(var(--u)*1)] -bottom-[calc(var(--u)*1)] size-[calc(var(--u)*13)] rounded-full border-[calc(var(--u)*2.5)]"
            style={{ background: loc.online ? t.success : "#8e8e93", borderColor: t.dark ? "#1f2228" : "#ffffff" }}
          />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*21)] font-semibold" style={{ color: t.text }}>
          {person.name}
        </span>
        <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
          {place}
        </span>
      </span>
      {loc && (
        <span className="shrink-0 text-[calc(var(--u)*12)] tabular-nums" style={{ color: t.muted }}>
          {loc.online ? timeAgo(loc.updatedAt, lang, now) : lang("UI_MAPS_OFFLINE")}
        </span>
      )}
      <ChevronRight className="w-[calc(var(--u)*16)] shrink-0" style={{ color: t.muted }} strokeWidth={2.2} />
    </button>
  );
}
