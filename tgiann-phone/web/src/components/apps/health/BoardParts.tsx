import { faCrown } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import Avatar from "@/components/Avatar";
import { FaIcon } from "@/components/ui/FaIcon";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import type { BoardMetric, BoardRow } from "@/components/apps/health/healthApi";
import { boardValue } from "@/components/apps/health/boardFormat";

const PLACE = ["#ffd60a", "#c7c7cc", "#d08a4e"] as const;
const u = (n: number) => `calc(var(--u) * ${n})`;

function PodiumSpot({ row, place, metric, me }: { row: BoardRow; place: number; metric: BoardMetric; me: boolean }) {
  const lang = useLang();
  const t = useSettingsTheme();
  const color = PLACE[place];
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-[calc(var(--u)*6)]" style={{ paddingTop: u(place === 0 ? 0 : 26) }}>
      <span className="relative">
        {place === 0 && (
          <span className="absolute -top-[calc(var(--u)*20)] left-1/2 flex -translate-x-1/2" style={{ color }}>
            <FaIcon icon={faCrown} className="size-[calc(var(--u)*20)]" />
          </span>
        )}
        <span className="flex rounded-full p-[calc(var(--u)*3)]" style={{ background: color }}>
          <Avatar src={row.avatar} name={row.name} initialSize={place === 0 ? 32 : 26} className={place === 0 ? "size-[calc(var(--u)*84)]" : "size-[calc(var(--u)*66)]"} />
        </span>
        <span
          className="absolute -bottom-[calc(var(--u)*6)] left-1/2 flex size-[calc(var(--u)*22)] items-center -translate-x-1/2 justify-center rounded-full text-[calc(var(--u)*12)] font-black text-black"
          style={{ background: color }}
        >
          {place + 1}
        </span>
      </span>
      <span className="mt-[calc(var(--u)*6)] w-full truncate text-center text-[calc(var(--u)*13)] font-semibold" style={{ color: me ? "#0089ff" : t.text }}>
        {row.name}
      </span>
      <span className="text-[calc(var(--u)*12)] font-bold tabular-nums" style={{ color: t.muted }}>
        {boardValue(metric, row.value, lang)}
      </span>
    </div>
  );
}

/** Top three: the winner in the middle with a crown, second left, third right. */
export function Podium({ rows, metric, myId }: { rows: BoardRow[]; metric: BoardMetric; myId: number }) {
  const order = [1, 0, 2].filter((i) => rows[i]);
  return (
    <div className="flex items-start justify-center gap-[calc(var(--u)*8)] pt-[calc(var(--u)*24)]">
      {order.map((i) => (
        <PodiumSpot key={rows[i].accountId} row={rows[i]} place={i} metric={metric} me={rows[i].accountId === myId} />
      ))}
    </div>
  );
}

/** One place on the list under the podium. */
export function BoardLine({ row, rank, metric, me }: { row: BoardRow; rank: number; metric: BoardMetric; me: boolean }) {
  const lang = useLang();
  const t = useSettingsTheme();
  return (
    <div className="flex items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*14)] px-[calc(var(--u)*12)] py-[calc(var(--u)*9)]" style={{ background: me ? "rgba(0,137,255,0.14)" : t.card }}>
      <span className="w-[calc(var(--u)*24)] text-center text-[calc(var(--u)*14)] font-bold tabular-nums" style={{ color: t.muted }}>
        {rank}
      </span>
      <Avatar src={row.avatar} name={row.name} initialSize={14} className="size-[calc(var(--u)*36)] shrink-0" />
      <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*15)] font-semibold" style={{ color: t.text }}>
        {row.name}
      </span>
      <span className="text-[calc(var(--u)*14)] font-bold tabular-nums" style={{ color: t.text }}>
        {boardValue(metric, row.value, lang)}
      </span>
    </div>
  );
}
