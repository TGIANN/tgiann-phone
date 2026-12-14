import { useStreamerHides } from "@/lib/streamer";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, Navigation, NavigationOff, Phone, Route, UserRoundMinus, UserRoundSearch } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { openDraft } from "@/store/chatSlice";
import { openApp } from "@/store/phoneSlice";
import { CHAT_SCREENS } from "@/lib/chatApps";
import { startCall } from "@/lib/call";
import { useLang } from "@/hooks/useLang";
import Avatar from "@/components/Avatar";
import type { PersonEntry } from "@/components/apps/maps/find/useFindPeople";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { focusAbovePanel } from "@/components/apps/maps/find/focusAbovePanel";
import { usePersonIdentity } from "@/components/apps/maps/find/usePersonIdentity";
import { usePersonPlace } from "@/components/apps/maps/find/people/usePersonPlace";
import { distanceBetween, expiryLabel, timeAgo } from "@/components/apps/maps/find/findFormat";
import { ActionTile, TextRow } from "@/components/apps/maps/find/buttons";
import { useDirections } from "@/components/apps/maps/find/useDirections";
import { pointInfo } from "@/lib/maps/mapsClient";

interface PersonCardProps {
  entry: PersonEntry;
  now: number;
  onShare: () => void;
  onStopMine: () => void;
  onRemoveTheirs: () => void;
  onRequest: () => void;
}

/** Find person card: where they are, Directions / Call / Message, sharing controls. */
export default function PersonCard({ entry, now, onShare, onStopMine, onRemoveTheirs, onRequest }: PersonCardProps) {
  const t = useFindTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const directions = useDirections();
  const person = usePersonIdentity(entry.number, entry.serverName, entry.serverAvatar);
  const place = usePersonPlace(entry);
  const loc = entry.location;
  const [street, setStreet] = useState<string | null>(null);
  const hideLocation = useStreamerHides("location");
  const lookedUp = useRef<{ x: number; y: number } | null>(null);
  const focused = useRef(false);

  // Street under the person: looked up again only after they moved a block
  useEffect(() => {
    if (!loc) return;
    if (!focused.current) {
      focused.current = true;
      focusAbovePanel(dispatch, loc);
    }
    if (lookedUp.current && distanceBetween(lookedUp.current, loc) < 60) return;
    lookedUp.current = { x: loc.x, y: loc.y };
    let cancelled = false;
    void pointInfo(loc).then((info) => {
      if (!cancelled) setStreet([info?.street, info?.zone].filter(Boolean).join(", ") || null);
    });
    return () => {
      cancelled = true;
    };
  }, [loc, dispatch]);

  const message = () => {
    dispatch(openDraft({ app: "sms", address: entry.number }));
    dispatch(openApp(CHAT_SCREENS.sms));
  };

  return (
    <div className="absolute inset-0 overflow-y-auto px-[calc(var(--u)*14)] pb-[calc(var(--u)*16)] [&::-webkit-scrollbar]:hidden">
      <div className="flex items-center gap-[calc(var(--u)*12)]">
        <Avatar src={person.avatarUrl} name={person.name} initialSize={22} className="size-[calc(var(--u)*56)] shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[calc(var(--u)*20)] leading-[calc(var(--u)*26)] font-semibold" style={{ color: t.text }}>
            {person.name}
          </span>
          <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
            {hideLocation ? lang("UI_STREAMER_HIDDEN_LOCATION") : (street ?? place)}
          </span>
          {loc && (
            <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: loc.online ? t.success : t.muted }}>
              {loc.online ? timeAgo(loc.updatedAt, lang, now) : lang("UI_MAPS_LAST_SEEN", timeAgo(loc.updatedAt, lang, now))}
            </span>
          )}
        </div>
      </div>

      <div className="mt-[calc(var(--u)*14)] flex gap-[calc(var(--u)*8)]">
        <ActionTile icon={Route} label={lang("UI_MAPS_DIRECTIONS")} onClick={() => loc && directions(loc, person.name)} disabled={!loc} hint={lang("UI_MAPS_NO_LOCATION")} />
        <ActionTile icon={Phone} label={lang("UI_MAPS_CALL")} onClick={() => void startCall(entry.number)} />
        <ActionTile icon={MessageCircle} label={lang("UI_MAPS_MESSAGE")} onClick={message} />
      </div>

      <div className="mt-[calc(var(--u)*12)] overflow-hidden rounded-[calc(var(--u)*16)]" style={{ background: t.card }}>
        {entry.mine ? (
          <TextRow
            icon={NavigationOff}
            label={lang("UI_MAPS_STOP_SHARING")}
            danger
            onClick={onStopMine}
            trailing={
              <span className="shrink-0 text-[calc(var(--u)*12)] font-normal" style={{ color: t.muted }}>
                {expiryLabel(entry.mine.expiresAt, lang, now)}
              </span>
            }
          />
        ) : (
          <TextRow icon={Navigation} label={lang("UI_MAPS_SHARE_MY_LOCATION")} onClick={onShare} />
        )}
        <div className="ml-[calc(var(--u)*42)] h-px" style={{ background: t.divider }} />
        {entry.theirs ? (
          <TextRow icon={UserRoundMinus} label={lang("UI_MAPS_REMOVE_PERSON", person.name)} danger onClick={onRemoveTheirs} />
        ) : (
          <TextRow icon={UserRoundSearch} label={lang("UI_MAPS_REQUEST_LOCATION")} onClick={onRequest} />
        )}
      </div>
    </div>
  );
}
