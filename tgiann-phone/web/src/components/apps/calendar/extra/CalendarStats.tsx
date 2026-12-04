import { useEffect } from "react";
import { Trophy } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useIsAppPreview } from "@/lib/appPreview";
import Segmented from "@/components/common/Segmented";
import { useCalendarBoot } from "@/components/apps/calendar/useCalendarData";
import ExtraScreen, { ExtraList } from "@/components/apps/calendar/extra/ExtraScreen";
import StatsChart from "@/components/apps/calendar/extra/StatsChart";
import { JobRow, OrganizerRow, StatTiles } from "@/components/apps/calendar/extra/StatsParts";
import { loadStats, setStatsPeriod, useExtraStore } from "@/components/apps/calendar/extra/extraStore";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import { Caption, Spinner, StateMessage } from "@/components/apps/calendar/extra/parts";
import { PERIOD_LABEL, STATS_PERIODS, type StatsPeriodKey, type StatsTopJob, type StatsTopPlayer } from "@/components/apps/calendar/extra/statsTypes";

type Item =
  | { kind: "period" }
  | { kind: "tiles" }
  | { kind: "chart" }
  | { kind: "caption"; label: string; right?: string }
  | { kind: "player"; player: StatsTopPlayer; rank: number; last: boolean }
  | { kind: "job"; job: StatsTopJob; max: number; first: boolean; last: boolean }
  | { kind: "empty"; id: string };

export default function CalendarStats() {
  const t = useExtraTheme();
  const lang = useLang();
  const anim = useAnim();
  const preview = useIsAppPreview();
  const boot = useCalendarBoot();
  const period = useExtraStore((s) => s.statsPeriod);
  const data = useExtraStore((s) => s.stats);
  const status = useExtraStore((s) => s.statsStatus);
  const error = useExtraStore((s) => s.statsError);
  const enabled = Boolean(boot?.eventsEnabled);

  useEffect(() => {
    if (preview || !enabled) return;
    loadStats();
  }, [preview, enabled]);

  const items: Item[] = [];
  if (data) {
    const current = data.periods[period];
    const players = current?.topPlayers ?? [];
    const jobs = current?.topJobs ?? [];
    const maxJob = Math.max(1, ...jobs.map((j) => j.count));
    items.push({ kind: "period" }, { kind: "tiles" }, { kind: "chart" }, { kind: "caption", label: lang("UI_CAL_STATS_TOP_ORGANIZERS"), right: lang("UI_CAL_STATS_EVENTS", current?.total ?? 0) });
    if (players.length) players.forEach((player, i) => items.push({ kind: "player", player, rank: i + 1, last: i === players.length - 1 }));
    else items.push({ kind: "empty", id: "players" });
    items.push({ kind: "caption", label: lang("UI_CAL_STATS_TOP_JOBS") });
    if (jobs.length) jobs.forEach((job, i) => items.push({ kind: "job", job, max: maxJob, first: i === 0, last: i === jobs.length - 1 }));
    else items.push({ kind: "empty", id: "jobs" });
  }

  const render = (item: Item) => {
    switch (item.kind) {
      case "period":
        return (
          <Segmented<StatsPeriodKey>
            value={period}
            options={STATS_PERIODS.map((key) => ({ value: key, label: lang(PERIOD_LABEL[key].tab) }))}
            onChange={setStatsPeriod}
            size="xs"
            transition={anim.calSelect.transition}
            theme={{ track: t.raised, thumb: t.dark ? "#3a3f48" : "#ffffff", text: t.muted, activeText: t.text, hoverText: t.text }}
          />
        );
      case "tiles":
        return data && <StatTiles data={data} period={period} onSelect={setStatsPeriod} />;
      case "chart":
        return data && <StatsChart data={data} />;
      case "caption":
        return (
          <div className="pt-[calc(var(--u)*10)]">
            <Caption right={item.right && <span className="text-[calc(var(--u)*12)] tabular-nums" style={{ color: t.faint }}>{item.right}</span>}>{item.label}</Caption>
          </div>
        );
      case "player":
        return <OrganizerRow player={item.player} rank={item.rank} first={item.rank === 1} last={item.last} />;
      case "job":
        return <JobRow job={item.job} max={item.max} first={item.first} last={item.last} />;
      case "empty":
        return (
          <div className="flex items-center justify-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*14)] py-[calc(var(--u)*18)] text-[calc(var(--u)*13)]" style={{ background: t.card, color: t.muted }}>
            <Trophy className="size-[calc(var(--u)*16)]" strokeWidth={2} />
            {lang("UI_CAL_STATS_EMPTY")}
          </div>
        );
    }
  };

  let body;
  if (!boot) body = <Spinner />;
  else if (!enabled) body = <StateMessage title={lang("UI_CAL_PUBLIC_OFF_TITLE")} desc={lang("UI_CAL_PUBLIC_OFF_DESC")} />;
  else if (!data && status === "error") body = <StateMessage title={lang("UI_CAL_STATS_ERROR_TITLE")} desc={lang(error ?? "UI_CAL_ERR_FAILED")} onRetry={() => loadStats()} />;
  else if (!data) body = <Spinner />;
  else
    body = (
      <ExtraList<Item>
        items={items}
        getItemKey={(item, i) => (item.kind === "player" ? `p${item.player.citizenId}` : item.kind === "job" ? `j${item.job.job}` : `${item.kind}${i}`)}
        estimateSize={56}
        gap={0}
        paddingStart={2}
        renderItem={(item) => <div className={item.kind === "period" ? "pb-[calc(var(--u)*10)]" : item.kind === "tiles" || item.kind === "chart" ? "pb-[calc(var(--u)*12)]" : undefined}>{render(item)}</div>}
      />
    );

  return <ExtraScreen title={lang("UI_CAL_STATS_TITLE")}>{body}</ExtraScreen>;
}
