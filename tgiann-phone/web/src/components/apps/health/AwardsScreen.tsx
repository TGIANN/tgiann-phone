import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import HealthPage, { type HealthRow } from "@/components/apps/health/HealthPage";
import Medal from "@/components/apps/health/Medal";
import AwardSheet from "@/components/apps/health/AwardSheet";
import { AWARD_GROUPS, AWARDS, type AwardDef, type AwardState } from "@/components/apps/health/healthAwards";
import { openAward, useHealthNav } from "@/components/apps/health/healthNav";
import type { HealthState } from "@/components/apps/health/useHealth";

const PER_ROW = 3;
const RECENT = 3;

function AwardTile({ award, state }: { award: AwardDef; state?: AwardState }) {
  const lang = useLang();
  const t = useSettingsTheme();
  return (
    <button
      type="button"
      onClick={() => openAward(award.id)}
      className="flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*16)] px-[calc(var(--u)*4)] py-[calc(var(--u)*10)] transition duration-150 hover:brightness-[1.06] active:scale-96"
    >
      <Medal award={award} earned={!!state} size={86} />
      <span className="line-clamp-2 text-center text-[calc(var(--u)*12)] leading-[calc(var(--u)*15)] font-semibold" style={{ color: state ? t.text : t.muted }}>
        {lang(`UI_HEALTH_AWARD_${award.id.toUpperCase()}`)}
      </span>
      {state && state.count > 1 && (
        <span className="text-[calc(var(--u)*11)] font-bold tabular-nums" style={{ color: t.muted }}>
          ×{state.count}
        </span>
      )}
    </button>
  );
}

function Section({ title, awards, states }: { title: string; awards: AwardDef[]; states: Record<string, AwardState> }) {
  const t = useSettingsTheme();
  const rows = Array.from({ length: Math.ceil(awards.length / PER_ROW) }, (_, i) => awards.slice(i * PER_ROW, i * PER_ROW + PER_ROW));
  return (
    <div className="flex flex-col gap-[calc(var(--u)*4)] rounded-[calc(var(--u)*18)] p-[calc(var(--u)*8)]" style={{ background: t.card }}>
      <span className="px-[calc(var(--u)*8)] pt-[calc(var(--u)*6)] text-[calc(var(--u)*17)] font-bold" style={{ color: t.text }}>
        {title}
      </span>
      {rows.map((row) => (
        <div key={row[0].id} className="flex">
          {row.map((award) => (
            <AwardTile key={award.id} award={award} state={states[award.id]} />
          ))}
          {Array.from({ length: PER_ROW - row.length }, (_, i) => (
            <span key={i} className="flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Awards: the latest earned ones, then every award by group; unearned ones stay grey. */
export default function AwardsScreen({ health }: { health: HealthState }) {
  const lang = useLang();
  const t = useSettingsTheme();
  const openId = useHealthNav((s) => s.award);
  const states = health.data?.awards ?? {};
  const earned = AWARDS.filter((a) => states[a.id]).sort((a, b) => states[b.id].last - states[a.id].last);
  const open = AWARDS.find((a) => a.id === openId) ?? null;

  const rows: HealthRow[] = [
    {
      key: "count",
      node: (
        <p className="px-[calc(var(--u)*6)] text-[calc(var(--u)*14)]" style={{ color: t.muted }}>
          {lang("UI_HEALTH_AWARDS_COUNT", earned.length, AWARDS.length)}
        </p>
      ),
    },
    ...(earned.length ? [{ key: "recent", node: <Section title={lang("UI_HEALTH_AWARDS_RECENT")} awards={earned.slice(0, RECENT)} states={states} /> }] : []),
    ...AWARD_GROUPS.map((group) => ({
      key: group,
      node: <Section title={lang(`UI_HEALTH_AWARDS_${group.toUpperCase()}`)} awards={AWARDS.filter((a) => a.group === group)} states={states} />,
    })),
    { key: "space", node: <span className="block h-[calc(var(--u)*60)]" /> },
  ];

  return (
    <>
      <HealthPage title={lang("UI_HEALTH_AWARDS")} rows={rows} />
      <AwardSheet award={open} state={open ? states[open.id] : undefined} onClose={() => openAward(null)} />
    </>
  );
}
