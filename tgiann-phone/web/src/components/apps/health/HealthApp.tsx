import { useState } from "react";
import NavStack, { type NavScreen } from "@/components/nav/NavStack";
import SummaryScreen from "@/components/apps/health/SummaryScreen";
import AwardsScreen from "@/components/apps/health/AwardsScreen";
import BoardScreen from "@/components/apps/health/BoardScreen";
import HealthTabBar from "@/components/apps/health/HealthTabBar";
import { useHealthNav } from "@/components/apps/health/healthNav";
import MetricDetail from "@/components/apps/health/MetricDetail";
import ActivityDetail from "@/components/apps/health/ActivityDetail";
import { useHealth } from "@/components/apps/health/useHealth";
import type { MetricId } from "@/components/apps/health/healthMetrics";

type HealthView = { kind: "activity" } | { kind: "metric"; id: MetricId };

/** Health: Summary, Awards and Leaderboard tabs under a floating bar; metric and Activity pages push over Summary. */
export default function HealthApp() {
  const health = useHealth();
  const tab = useHealthNav((s) => s.tab);
  const [stack, setStack] = useState<HealthView[]>([]);
  const push = (view: HealthView) => setStack((s) => [...s, view]);
  const pop = () => setStack((s) => s.slice(0, -1));

  const screens: NavScreen[] = stack.map((view, i) => ({
    key: `${i}:${view.kind === "metric" ? view.id : view.kind}`,
    node: view.kind === "metric" ? <MetricDetail id={view.id} health={health} onBack={pop} /> : <ActivityDetail health={health} onBack={pop} />,
  }));

  return (
    <>
      <NavStack screens={screens}>
        {tab === "awards" ? (
          <AwardsScreen health={health} />
        ) : tab === "board" ? (
          <BoardScreen />
        ) : (
          <SummaryScreen health={health} onActivity={() => push({ kind: "activity" })} onMetric={(id) => push({ kind: "metric", id })} />
        )}
      </NavStack>
      {stack.length === 0 && <HealthTabBar />}
    </>
  );
}
