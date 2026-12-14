import type { CSSProperties } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import Avatar from "@/components/Avatar";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import {
  PERIOD_LABEL,
  STATS_PERIODS,
  type EventStatsPayload,
  type StatsPeriodKey,
  type StatsTopJob,
  type StatsTopPlayer,
} from "@/components/apps/calendar/extra/statsTypes";
import Tooltip from "@/components/Tooltip";

/** Slices of the 30 entry daily series compared against the slice before them (same as tgiann-event). */
const DELTA: Partial<
  Record<StatsPeriodKey, [[number, number], [number, number]]>
> = {
  last7: [
    [23, 30],
    [16, 23],
  ],
  last15: [
    [15, 30],
    [0, 15],
  ],
};

const sum = (values: number[], [from, to]: [number, number]) =>
  values.slice(from, to).reduce((a, b) => a + b, 0);

function Delta({ diff }: { diff: number }) {
  const t = useExtraTheme();
  const lang = useLang();
  const color = diff > 0 ? t.success : diff < 0 ? t.danger : t.faint;
  return (
    <Tooltip label={lang("UI_CAL_STATS_VS_PREV")} asChild>
      <span
        className="flex items-center gap-[calc(var(--u)*2)] text-[calc(var(--u)*11)] leading-none font-semibold tabular-nums"
        style={{ color }}
      >
        {diff > 0 && (
          <ArrowUp className="size-[calc(var(--u)*11)]" strokeWidth={2.6} />
        )}
        {diff < 0 && (
          <ArrowDown className="size-[calc(var(--u)*11)]" strokeWidth={2.6} />
        )}
        {diff > 0 ? `+${diff}` : diff}
      </span>
    </Tooltip>
  );
}

/** Totals of every period; the selected one is outlined and tapping a tile selects its period. */
export function StatTiles({
  data,
  period,
  onSelect,
}: {
  data: EventStatsPayload;
  period: StatsPeriodKey;
  onSelect: (p: StatsPeriodKey) => void;
}) {
  const t = useExtraTheme();
  const lang = useLang();
  const counts = data.daily.map((d) => d.count);
  return (
    <div className="grid grid-cols-3 gap-[calc(var(--u)*8)]">
      {STATS_PERIODS.map((key) => {
        const active = key === period;
        const delta = DELTA[key];
        return (
          <button
            key={key}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(key)}
            className="flex h-[calc(var(--u)*72)] cursor-pointer flex-col justify-between rounded-[calc(var(--u)*14)] border p-[calc(var(--u)*10)] text-left transition-[border-color,background-color,transform,translate,scale,rotate] duration-150 hover:border-[var(--tile-ring)] active:scale-97"
            style={
              {
                background: active ? t.accentSoft : t.card,
                borderColor: active ? t.accent : "transparent",
                boxShadow: t.cardShadow,
                "--tile-ring": t.accent,
              } as CSSProperties
            }
          >
            <span
              className="truncate text-[calc(var(--u)*11)] leading-none font-medium uppercase"
              style={{ color: t.muted }}
            >
              {lang(PERIOD_LABEL[key].tile)}
            </span>
            <span className="flex items-end justify-between gap-[calc(var(--u)*4)]">
              <span
                className="text-[calc(var(--u)*22)] leading-none font-bold tabular-nums"
                style={{ color: active ? t.accent : t.text }}
              >
                {data.totals[key] ?? 0}
              </span>
              {delta && (
                <Delta diff={sum(counts, delta[0]) - sum(counts, delta[1])} />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const ROW =
  "flex h-[calc(var(--u)*56)] items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*12)]";

export function OrganizerRow({
  player,
  rank,
  first,
  last,
}: {
  player: StatsTopPlayer;
  rank: number;
  first: boolean;
  last: boolean;
}) {
  const t = useExtraTheme();
  const lang = useLang();
  return (
    <div
      className={cn(
        ROW,
        first && "rounded-t-[calc(var(--u)*14)]",
        last && "rounded-b-[calc(var(--u)*14)]",
      )}
      style={{
        background: t.card,
        borderTop: first ? undefined : `1px solid ${t.divider}`,
      }}
    >
      <span
        className="flex size-[calc(var(--u)*24)] shrink-0 items-center justify-center rounded-full text-[calc(var(--u)*12)] font-bold tabular-nums"
        style={{
          background:
            rank === 1 ? t.accent : rank <= 3 ? t.raised : "transparent",
          color: rank === 1 ? t.onAccent : t.muted,
        }}
      >
        {rank}
      </span>
      <Avatar
        src={player.img}
        name={player.name}
        initialSize={14}
        className="size-[calc(var(--u)*36)] shrink-0"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*3)]">
        <span
          className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*18)] font-medium"
          style={{ color: t.text }}
        >
          {player.name}
        </span>
        {player.job && (
          <span
            className="truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*14)]"
            style={{ color: t.muted }}
          >
            {player.job}
          </span>
        )}
      </span>
      <span
        className="shrink-0 text-[calc(var(--u)*13)] font-semibold tabular-nums"
        style={{ color: rank === 1 ? t.accent : t.text }}
      >
        {lang("UI_CAL_STATS_EVENTS", player.count)}
      </span>
    </div>
  );
}

export function JobRow({
  job,
  max,
  first,
  last,
}: {
  job: StatsTopJob;
  max: number;
  first: boolean;
  last: boolean;
}) {
  const t = useExtraTheme();
  return (
    <div
      className={cn(
        ROW,
        "h-[calc(var(--u)*52)] flex-col items-stretch justify-center gap-[calc(var(--u)*6)]",
        first && "rounded-t-[calc(var(--u)*14)]",
        last && "rounded-b-[calc(var(--u)*14)]",
      )}
      style={{
        background: t.card,
        borderTop: first ? undefined : `1px solid ${t.divider}`,
      }}
    >
      <span className="flex items-center justify-between gap-[calc(var(--u)*8)] text-[calc(var(--u)*14)] leading-none">
        <span className="truncate font-medium" style={{ color: t.text }}>
          {job.label}
        </span>
        <span
          className="shrink-0 font-semibold tabular-nums"
          style={{ color: t.muted }}
        >
          {job.count}
        </span>
      </span>
      <span
        className="h-[calc(var(--u)*4)] overflow-hidden rounded-full"
        style={{ background: t.raised }}
      >
        <span
          className="block h-full rounded-full"
          style={{
            width: `${Math.max(4, (job.count / Math.max(1, max)) * 100)}%`,
            background: t.accent,
          }}
        />
      </span>
    </div>
  );
}
