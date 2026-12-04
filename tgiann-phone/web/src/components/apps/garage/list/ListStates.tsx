import { CarFront, CloudOff, SearchX } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import EmptyState from "@/components/common/EmptyState";
import { CARD_H } from "@/components/apps/garage/list/VehicleCard";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";

export type ListStateKind = "loading" | "error" | "empty" | "nomatch";

/** Placeholder card with the real card's silhouette while the fleet loads. */
function SkeletonCard({ t }: { t: GarageTheme }) {
  const bar = t.dark ? "rgba(255,255,255,0.06)" : "rgba(17,24,39,0.06)";
  return (
    <div className="px-[calc(var(--u)*16)] pb-[calc(var(--u)*12)]">
      <div className="flex flex-col gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*24)] p-[calc(var(--u)*16)]" style={{ height: `calc(var(--u) * ${CARD_H - 12})`, background: t.card, border: `1px solid ${t.cardBorder}` }}>
        <div className="flex gap-[calc(var(--u)*12)]">
          <div className="flex flex-1 flex-col gap-[calc(var(--u)*8)]">
            <span className="h-[calc(var(--u)*16)] w-[70%] rounded-full" style={{ background: bar }} />
            <span className="h-[calc(var(--u)*12)] w-[45%] rounded-full" style={{ background: bar }} />
            <span className="mt-[calc(var(--u)*4)] h-[calc(var(--u)*20)] w-[calc(var(--u)*80)] rounded-[calc(var(--u)*5)]" style={{ background: bar }} />
          </div>
          <span className="h-[calc(var(--u)*70)] w-[calc(var(--u)*150)] rounded-[calc(var(--u)*18)]" style={{ background: bar }} />
        </div>
        <span className="mt-auto h-[calc(var(--u)*24)] w-[calc(var(--u)*100)] rounded-full" style={{ background: bar }} />
      </div>
    </div>
  );
}

/** Loading skeletons, load error with retry, empty fleet, and a filter/search with no hits. */
export default function ListStates({ kind, t, onRetry }: { kind: ListStateKind; t: GarageTheme; onRetry: () => void }) {
  const lang = useLang();
  if (kind === "loading") {
    return (
      <div aria-busy>
        <SkeletonCard t={t} />
        <SkeletonCard t={t} />
        <SkeletonCard t={t} />
      </div>
    );
  }
  const theme = { chip: t.dark ? t.control : "#e9ebf0", text: t.text, muted: t.muted };
  const icon = kind === "error" ? CloudOff : kind === "empty" ? CarFront : SearchX;
  const key = kind === "error" ? "LOAD_FAILED" : kind === "empty" ? "EMPTY" : "NO_MATCH";
  return (
    <EmptyState
      icon={icon}
      theme={theme}
      size="md"
      title={lang(`UI_GARAGE_${key}`)}
      desc={lang(`UI_GARAGE_${key}_HINT`)}
      className="pt-[calc(var(--u)*56)]"
      action={
        kind === "error" ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-[calc(var(--u)*4)] h-[calc(var(--u)*38)] cursor-pointer rounded-full px-[calc(var(--u)*20)] text-[calc(var(--u)*14)] font-semibold text-white transition duration-150 hover:opacity-90 active:scale-96"
            style={{ background: t.accent }}
          >
            {lang("UI_GARAGE_RETRY")}
          </button>
        ) : undefined
      }
    />
  );
}
