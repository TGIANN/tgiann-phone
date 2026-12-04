import { useState } from "react";
import { Navigation } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import Avatar from "@/components/Avatar";
import Segmented from "@/components/common/Segmented";
import type { ShareDuration } from "@/components/apps/maps/mapsApi";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { usePersonIdentity } from "@/components/apps/maps/find/usePersonIdentity";
import { PillButton } from "@/components/apps/maps/find/buttons";

export interface DurationTarget {
  number: string;
  serverName?: string;
  serverAvatar?: string;
  /** Answering their request instead of starting a new share. */
  requestId?: number;
}

interface ShareDurationSheetProps {
  target: DurationTarget | null;
  busy: boolean;
  onConfirm: (duration: ShareDuration) => void;
  onClose: () => void;
}

const HINTS: Record<ShareDuration, string> = { "1h": "UI_MAPS_DUR_1H_HINT", eod: "UI_MAPS_DUR_EOD_HINT", forever: "UI_MAPS_DUR_FOREVER_HINT" };

/** Who gets the location + for how long (1 hour / until end of day / indefinitely). */
export default function ShareDurationSheet({ target, busy, onConfirm, onClose }: ShareDurationSheetProps) {
  const t = useFindTheme();
  return (
    <Sheet open={target !== null} onClose={onClose} background={t.sheet} className="px-[calc(var(--u)*18)] pt-[calc(var(--u)*22)] pb-[calc(var(--u)*30)]">
      {target && <Body target={target} busy={busy} onConfirm={onConfirm} />}
    </Sheet>
  );
}

function Body({ target, busy, onConfirm }: { target: DurationTarget; busy: boolean; onConfirm: (duration: ShareDuration) => void }) {
  const t = useFindTheme();
  const lang = useLang();
  const person = usePersonIdentity(target.number, target.serverName, target.serverAvatar);
  const [duration, setDuration] = useState<ShareDuration>("1h");
  const answering = target.requestId !== undefined;

  return (
    <div className="flex flex-col items-center text-center">
      <span className="relative">
        <Avatar src={person.avatarUrl} name={person.name} initialSize={26} className="size-[calc(var(--u)*64)]" />
        <span className="absolute -right-[calc(var(--u)*2)] -bottom-[calc(var(--u)*2)] flex size-[calc(var(--u)*26)] items-center justify-center rounded-full border-[calc(var(--u)*3)]" style={{ background: t.accent, borderColor: t.sheet }}>
          <Navigation className="w-[calc(var(--u)*12)] fill-white text-white" strokeWidth={2} />
        </span>
      </span>
      <p className="mt-[calc(var(--u)*12)] text-[calc(var(--u)*19)] leading-[calc(var(--u)*24)] font-semibold" style={{ color: t.text }}>
        {lang(answering ? "UI_MAPS_SHARE_WITH_REQ" : "UI_MAPS_SHARE_WITH", person.name)}
      </p>
      <p className="mt-[calc(var(--u)*6)] max-w-[calc(var(--u)*300)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
        {lang("UI_MAPS_SHARE_DESC")}
      </p>
      <Segmented
        value={duration}
        onChange={setDuration}
        size="xs"
        theme={t.segmented}
        className="mt-[calc(var(--u)*20)] w-full"
        options={[
          { value: "1h", label: lang("UI_MAPS_DUR_1H") },
          { value: "eod", label: lang("UI_MAPS_DUR_EOD") },
          { value: "forever", label: lang("UI_MAPS_DUR_FOREVER") },
        ]}
      />
      <p className="mt-[calc(var(--u)*10)] h-[calc(var(--u)*18)] text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
        {lang(HINTS[duration])}
      </p>
      <PillButton onClick={() => onConfirm(duration)} disabled={busy} className="mt-[calc(var(--u)*16)]">
        {lang(answering ? "UI_MAPS_ACCEPT_SHARE" : "UI_MAPS_SHARE_LOCATION")}
      </PillButton>
    </div>
  );
}
