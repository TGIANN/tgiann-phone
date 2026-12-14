import { Banknote, Hourglass, MapPin, Navigation, ShieldAlert } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { formatMoney } from "@/lib/money";
import IconButton from "@/components/common/IconButton";
import InfoRow from "@/components/apps/garage/tiles/InfoRow";
import Section from "@/components/apps/garage/tiles/Section";
import { useNow } from "@/components/apps/garage/useNow";
import { timeLeft } from "@/components/apps/garage/vehicleText";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle } from "@/components/apps/garage/garageTypes";

interface ImpoundCardProps {
  v: PhoneVehicle;
  t: GarageTheme;
  onRoute: () => void;
  routing: boolean;
}

/** Why it was taken, what it costs, when it can leave and where it waits. */
export default function ImpoundCard({ v, t, onRoute, routing }: ImpoundCardProps) {
  const lang = useLang();
  const impound = v.impound;
  const now = useNow(impound?.until, 30_000);
  if (!impound) return null;
  const tone = t.state.impounded;
  const waiting = typeof impound.until === "number" && impound.until > now;

  return (
    <Section title={lang("UI_GARAGE_IMPOUND")} t={t} pad={0}>
      <div className="flex items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*16)] py-[calc(var(--u)*14)]" style={{ background: tone.bg }}>
        <span className="flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full" style={{ background: tone.fg, color: t.dark ? "#1a1206" : "#ffffff" }}>
          <ShieldAlert className="size-[calc(var(--u)*19)]" strokeWidth={2.3} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" style={{ color: tone.fg }}>
            {waiting ? lang("UI_GARAGE_IMPOUND_HELD") : lang("UI_GARAGE_IMPOUND_READY")}
          </span>
          <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.text }}>
            {impound.reason || lang("UI_GARAGE_IMPOUND_NO_REASON")}
          </span>
        </span>
      </div>
      <InfoRow icon={Banknote} label={lang("UI_GARAGE_IMPOUND_FEE")} value={formatMoney(impound.fee)} t={t} divider={false} />
      <InfoRow icon={Hourglass} label={lang("UI_GARAGE_IMPOUND_RELEASE")} value={waiting ? timeLeft(impound.until as number, lang) : lang("UI_GARAGE_IMPOUND_NOW")} tone={waiting ? undefined : t.state.garaged.fg} t={t} />
      {impound.garage && (
        <InfoRow
          icon={MapPin}
          label={lang("UI_GARAGE_IMPOUND_LOT")}
          value={impound.garage.label}
          t={t}
          action={
            <IconButton label={lang("UI_GARAGE_ROUTE_IMPOUND_HINT")} size={32} side="top" bg={t.accentSoft} color={t.accent} disabled={routing} onClick={onRoute}>
              <Navigation className="size-[calc(var(--u)*15)]" strokeWidth={2.3} />
            </IconButton>
          }
        />
      )}
    </Section>
  );
}
