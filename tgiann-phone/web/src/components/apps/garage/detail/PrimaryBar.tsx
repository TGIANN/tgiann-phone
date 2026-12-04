import type { CSSProperties } from "react";
import { Loader2 } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { formatMoney } from "@/lib/money";
import { PRIMARY_META } from "@/components/apps/garage/primaryAction";
import { useGarage } from "@/components/apps/garage/garageStore";
import { useNow } from "@/components/apps/garage/useNow";
import { primaryKind, type useVehicleActions } from "@/components/apps/garage/useVehicleActions";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle } from "@/components/apps/garage/garageTypes";

export const PRIMARY_BAR_H = 112;

interface PrimaryBarProps {
  v: PhoneVehicle;
  t: GarageTheme;
  actions: ReturnType<typeof useVehicleActions>;
}

/** Sticky call to action that follows the state: valet when parked, map when out, route (with the fee) when impounded. */
export default function PrimaryBar({ v, t, actions }: PrimaryBarProps) {
  const lang = useLang();
  const valet = useGarage((s) => s.valet);
  const cooldownUntil = useGarage((s) => s.cooldownUntil);
  const now = useNow(cooldownUntil, 1000);
  const coolingDown = cooldownUntil > now;
  const base = primaryKind(v, valet?.enabled === true);
  const kind = base === "valet" && coolingDown ? "garage" : base;
  const meta = PRIMARY_META[kind];
  const Icon = meta.icon;
  const busy = actions.busy === "locate" || actions.busy === "route";
  const note = kind === "valet" && valet ? lang("UI_GARAGE_PRIMARY_VALET_FROM", formatMoney(valet.base)) : kind === "impound" && v.impound ? lang("UI_GARAGE_PRIMARY_IMPOUND_FEE", formatMoney(v.impound.fee)) : null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20" style={{ height: `calc(var(--u) * ${PRIMARY_BAR_H})` }}>
      <div className="absolute inset-x-0 top-0 h-[calc(var(--u)*28)]" style={{ background: `linear-gradient(180deg, ${t.bg}00, ${t.bg})` }} />
      <div className="absolute inset-x-0 top-[calc(var(--u)*28)] bottom-0 px-[calc(var(--u)*16)] pb-[calc(var(--u)*28)]" style={{ background: t.bg }}>
        <button
          type="button"
          aria-disabled={busy}
          onClick={() => !busy && actions.primary(kind)}
          className="pointer-events-auto flex h-[calc(var(--u)*54)] w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*9)] rounded-full bg-[var(--accent)] text-white shadow-[0_calc(var(--u)*8)_calc(var(--u)*20)_var(--glow)] transition duration-150 outline-none hover:bg-[var(--accent-hover)]*3)] active:scale-97"
          style={{ "--accent": t.accent, "--accent-hover": t.accentHover, "--glow": t.accentSoft } as CSSProperties}
        >
          {busy ? <Loader2 className="size-[calc(var(--u)*19)] animate-spin" strokeWidth={2.4} /> : <Icon className="size-[calc(var(--u)*19)]" strokeWidth={2.3} />}
          <span className="text-[calc(var(--u)*16)] leading-none font-semibold">{lang(meta.long)}</span>
          {note && <span className="text-[calc(var(--u)*14)] leading-none font-medium text-[rgba(255,255,255,0.72)]">{note}</span>}
        </button>
      </div>
    </div>
  );
}
