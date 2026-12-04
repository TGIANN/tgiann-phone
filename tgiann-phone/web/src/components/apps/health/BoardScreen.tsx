import { useEffect, useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import Segmented from "@/components/common/Segmented";
import { useGalleryTheme } from "@/components/home/widgetGallery/galleryTheme";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Switch } from "@/components/apps/settings/parts";
import HealthPage, { type HealthRow } from "@/components/apps/health/HealthPage";
import { BoardLine, Podium } from "@/components/apps/health/BoardParts";
import { boardValue } from "@/components/apps/health/boardFormat";
import { healthApi, type BoardData, type BoardMetric, type BoardRange } from "@/components/apps/health/healthApi";

/** Leaderboards: today, this week or all time by steps, Move or distance; a podium for the top three, the caller's
 *  own place, then the rest, and the switch that keeps the caller off every board. */
export default function BoardScreen() {
  const lang = useLang();
  const anim = useAnim();
  const t = useSettingsTheme();
  const gallery = useGalleryTheme();
  const [range, setRange] = useState<BoardRange>("day");
  const [metric, setMetric] = useState<BoardMetric>("steps");
  const [data, setData] = useState<BoardData | null>(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    void healthApi.board(range, metric).then((res) => {
      if (!alive) return;
      setData(res || null);
      setFailed(!res);
    });
    return () => {
      alive = false;
    };
  }, [range, metric, version]);

  const toggleHidden = () => {
    if (!data) return;
    const hidden = !data.hidden;
    setData({ ...data, hidden });
    void healthApi.setHidden(hidden).then(() => setVersion((v) => v + 1));
  };

  const filters: HealthRow = {
    key: "filters",
    node: (
      <div className="flex flex-col gap-[calc(var(--u)*8)]">
        <Segmented<BoardRange>
          value={range}
          options={[
            { value: "day", label: lang("UI_HEALTH_BOARD_DAY") },
            { value: "week", label: lang("UI_HEALTH_BOARD_WEEK") },
            { value: "all", label: lang("UI_HEALTH_BOARD_ALL") },
          ]}
          onChange={setRange}
          theme={gallery.segmented}
          size="sm"
          transition={anim.homeCustomize.thumb}
        />
        <Segmented<BoardMetric>
          value={metric}
          options={[
            { value: "steps", label: lang("UI_HEALTH_STEPS") },
            { value: "kcal", label: lang("UI_HEALTH_MOVE") },
            { value: "walk", label: lang("UI_HEALTH_BOARD_DISTANCE") },
          ]}
          onChange={setMetric}
          theme={gallery.segmented}
          size="sm"
          transition={anim.homeCustomize.thumb}
        />
      </div>
    ),
  };

  const state = (text: string, retry?: boolean): HealthRow => ({
    key: "state",
    node: (
      <button type="button" disabled={!retry} onClick={() => setVersion((v) => v + 1)} className="w-full py-[calc(var(--u)*50)] text-center text-[calc(var(--u)*14)] enabled:cursor-pointer" style={{ color: t.muted }}>
        {text}
      </button>
    ),
  });

  const rows: HealthRow[] = [filters];
  if (failed) rows.push(state(lang("UI_HEALTH_FAILED"), true));
  else if (!data) rows.push(state(lang("UI_HEALTH_BOARD_LOADING")));
  else {
    if (data.rows.length === 0) rows.push(state(lang("UI_HEALTH_BOARD_EMPTY")));
    else rows.push({ key: "podium", node: <Podium rows={data.rows.slice(0, 3)} metric={metric} myId={data.myId} /> });
    rows.push({
      key: "me",
      node: (
        <div className="flex items-center justify-between rounded-[calc(var(--u)*16)] px-[calc(var(--u)*14)] py-[calc(var(--u)*12)]" style={{ background: t.card }}>
          <span className="flex flex-col">
            <span className="text-[calc(var(--u)*12)] font-semibold" style={{ color: t.muted }}>
              {lang("UI_HEALTH_BOARD_YOU")}
            </span>
            <span className="text-[calc(var(--u)*20)] font-bold tabular-nums" style={{ color: t.text }}>
              {boardValue(metric, data.me.value, lang)}
            </span>
          </span>
          <span className="text-[calc(var(--u)*26)] font-black tabular-nums" style={{ color: "#0089ff" }}>
            {data.hidden ? lang("UI_HEALTH_BOARD_HIDDEN") : data.me.rank ? `#${data.me.rank}` : "-"}
          </span>
        </div>
      ),
    });
    data.rows.slice(3).forEach((row, i) => rows.push({ key: `r${row.accountId}`, node: <BoardLine row={row} rank={i + 4} metric={metric} me={row.accountId === data.myId} /> }));
    rows.push({
      key: "privacy",
      node: (
        <button type="button" onClick={toggleHidden} className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] px-[calc(var(--u)*14)] py-[calc(var(--u)*12)] text-left" style={{ background: t.card }}>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[calc(var(--u)*15)] font-semibold" style={{ color: t.text }}>
              {lang("UI_HEALTH_BOARD_SHOW_ME")}
            </span>
            <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
              {lang("UI_HEALTH_BOARD_SHOW_ME_DESC")}
            </span>
          </span>
          <Switch on={!data.hidden} />
        </button>
      ),
    });
  }

  return <HealthPage title={lang("UI_HEALTH_BOARD")} rows={rows} />;
}
