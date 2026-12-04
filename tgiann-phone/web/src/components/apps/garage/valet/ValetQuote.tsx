import type { CSSProperties } from "react";
import { Clock3, Loader2, Route, Warehouse } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useAppSelector } from "@/app/hooks";
import { formatMoney } from "@/lib/money";
import { formatDistance } from "@/lib/maps/format";
import InfoRow from "@/components/apps/garage/tiles/InfoRow";
import { useGarage } from "@/components/apps/garage/garageStore";
import { useNow } from "@/components/apps/garage/useNow";
import { clockLeft, errorText } from "@/components/apps/garage/vehicleText";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle, ValetQuoteResult } from "@/components/apps/garage/garageTypes";

interface ValetQuoteProps {
  v: PhoneVehicle;
  quote: ValetQuoteResult | null;
  t: GarageTheme;
  onConfirm: () => void;
}

/** What the delivery costs and why: distance, base + per km, cooldown. Paying is one clear button. */
export default function ValetQuote({ v, quote, t, onConfirm }: ValetQuoteProps) {
  const lang = useLang();
  const dict = useAppSelector((s) => s.lang.dict);
  const valet = useGarage((s) => s.valet);
  const cooldownUntil = useGarage((s) => s.cooldownUntil);
  const now = useNow(cooldownUntil);
  const cooldown = Math.max(0, (cooldownUntil - now) / 1000);

  if (!quote) {
    return (
      <div className="flex h-[calc(var(--u)*230)] items-center justify-center" style={{ color: t.muted }}>
        <Loader2 className="size-[calc(var(--u)*24)] animate-spin" strokeWidth={2.2} />
      </div>
    );
  }
  if (!quote.ok) {
    return (
      <p className="px-[calc(var(--u)*24)] py-[calc(var(--u)*40)] text-center text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)]" style={{ color: t.danger }}>
        {errorText(quote.error, dict)}
      </p>
    );
  }

  const price = quote.price ?? 0;
  const blocked = cooldown > 0;

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)]">
      <div className="flex flex-col items-center gap-[calc(var(--u)*2)] pt-[calc(var(--u)*4)]">
        <span className="text-[calc(var(--u)*40)] leading-[calc(var(--u)*46)] font-bold tracking-[-0.02em] tabular-nums" style={{ color: t.text }}>
          {formatMoney(price)}
        </span>
        {valet && (
          <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
            {lang("UI_GARAGE_VALET_BREAKDOWN", formatMoney(valet.base), formatMoney(valet.perKm))}
          </span>
        )}
      </div>
      <div className="overflow-hidden rounded-[calc(var(--u)*18)]" style={{ background: t.field }}>
        <InfoRow icon={Warehouse} label={lang("UI_GARAGE_VALET_FROM")} value={v.garage?.label ?? lang("UI_GARAGE_UNKNOWN_GARAGE")} t={t} divider={false} />
        <InfoRow icon={Route} label={lang("UI_GARAGE_VALET_DISTANCE")} value={formatDistance(quote.distance ?? 0, lang)} t={t} />
        <InfoRow icon={Clock3} label={lang("UI_GARAGE_VALET_COOLDOWN")} value={blocked ? clockLeft(cooldown) : lang("UI_GARAGE_VALET_READY")} tone={blocked ? t.state.impounded.fg : t.state.garaged.fg} t={t} />
      </div>
      <p className="px-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: t.faint }}>
        {lang("UI_GARAGE_VALET_NOTE")}
      </p>
      <button
        type="button"
        aria-disabled={blocked}
        onClick={() => !blocked && onConfirm()}
        className="flex h-[calc(var(--u)*52)] w-full items-center justify-center rounded-full text-[calc(var(--u)*16)] font-semibold text-white transition duration-150 outline-none bg-[var(--accent)] aria-disabled:cursor-default aria-disabled:opacity-45 aria-[disabled=false]:cursor-pointer aria-[disabled=false]:hover:bg-[var(--accent-hover)] aria-[disabled=false]:active:scale-97"
        style={{ "--accent": t.accent, "--accent-hover": t.accentHover, "--glow": t.accentSoft } as CSSProperties}
      >
        {blocked ? lang("UI_GARAGE_VALET_WAIT", clockLeft(cooldown)) : lang("UI_GARAGE_VALET_CONFIRM", formatMoney(price))}
      </button>
    </div>
  );
}
