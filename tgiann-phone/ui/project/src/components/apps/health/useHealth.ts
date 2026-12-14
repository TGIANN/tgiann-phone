import { useCallback, useEffect, useState } from "react";
import { healthApi, liveToday, type HealthData, type HealthDay, type HealthGoals } from "@/components/apps/health/healthApi";

const REFRESH_MS = 20000;
const LIVE_MS = 2000;
/** Days of history the app keeps loaded (month charts). */
export const HEALTH_DAYS = 30;

export interface HealthState {
  data: HealthData | null;
  failed: boolean;
  /** Today with the tracker's pending minute. */
  today: HealthDay | null;
  /** Live heart rate, 0 while unknown. */
  heartRate: number;
  reload: () => void;
  saveGoals: (goals: HealthGoals) => Promise<boolean>;
}

/** Loads the account's health (today, the last month, goals) while the app is up, refreshing every few seconds; the
 *  heart rate comes straight from the tracker. */
export function useHealth(): HealthState {
  const [data, setData] = useState<HealthData | null>(null);
  const [failed, setFailed] = useState(false);
  const [heartRate, setHeartRate] = useState(0);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () =>
      void healthApi.get(HEALTH_DAYS).then((res) => {
        if (!alive) return;
        if (res) {
          setData(res);
          setFailed(false);
        } else setFailed(true);
      });
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [version]);

  useEffect(() => {
    let alive = true;
    const poll = () => void healthApi.live().then((res) => alive && res && setHeartRate(res.heartRate));
    poll();
    const timer = window.setInterval(poll, LIVE_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  const saveGoals = useCallback(async (goals: HealthGoals) => {
    const ok = await healthApi.setGoals(goals);
    if (ok) setData((prev) => (prev ? { ...prev, goals } : prev));
    return ok;
  }, []);

  return { data, failed, today: data ? liveToday(data) : null, heartRate, reload, saveGoals };
}
