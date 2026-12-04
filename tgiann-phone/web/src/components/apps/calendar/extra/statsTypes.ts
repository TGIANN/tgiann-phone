export type StatsPeriodKey = "thisWeek" | "thisMonth" | "last7" | "last15" | "last30" | "allTime";

export const STATS_PERIODS: StatsPeriodKey[] = ["thisWeek", "thisMonth", "last7", "last15", "last30", "allTime"];

export const PERIOD_LABEL: Record<StatsPeriodKey, { tab: string; tile: string }> = {
  thisWeek: { tab: "UI_CAL_STATS_TAB_WEEK", tile: "UI_CAL_STATS_THIS_WEEK" },
  thisMonth: { tab: "UI_CAL_STATS_TAB_MONTH", tile: "UI_CAL_STATS_THIS_MONTH" },
  last7: { tab: "UI_CAL_STATS_TAB_7", tile: "UI_CAL_STATS_LAST_7" },
  last15: { tab: "UI_CAL_STATS_TAB_15", tile: "UI_CAL_STATS_LAST_15" },
  last30: { tab: "UI_CAL_STATS_TAB_30", tile: "UI_CAL_STATS_LAST_30" },
  allTime: { tab: "UI_CAL_STATS_TAB_ALL", tile: "UI_CAL_STATS_ALL_TIME" },
};

export interface StatsTopPlayer {
  citizenId: string;
  name: string;
  job: string | null;
  count: number;
  img?: string | null;
}

export interface StatsTopJob {
  job: string;
  label: string;
  count: number;
}

export interface StatsPeriod {
  total: number;
  topPlayers: StatsTopPlayer[];
  topJobs: StatsTopJob[];
}

export interface EventStatsPayload {
  totals: Partial<Record<StatsPeriodKey, number>>;
  /** 30 day buckets, oldest first; `t` is the local midnight in epoch seconds. */
  daily: { t: number; count: number }[];
  periods: Partial<Record<StatsPeriodKey, StatsPeriod>>;
}

export type BrowseFilter = "today" | "upcoming" | "expired" | "mine" | "pending";

export interface BrowseRequest {
  filter: BrowseFilter;
  types: string[];
  query: string;
}
