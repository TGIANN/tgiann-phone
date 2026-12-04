import { GrowBar } from "@/components/apps/health/GrowIn";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { faChevronRight, faHeart } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { FaIcon } from "@/components/ui/FaIcon";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import ActivityRings from "@/components/apps/health/ActivityRings";
import { HEART_TINT, RING } from "@/components/apps/health/healthMetrics";
import { standCount, type HealthDay, type HealthGoals } from "@/components/apps/health/healthApi";

/** Tappable summary card: tinted icon and name with a chevron, the content under it. */
export function HealthCard({ icon, label, color, side, onPress, children }: { icon: IconDefinition; label: string; color: string; side?: string; onPress?: () => void; children: ReactNode }) {
  const t = useSettingsTheme();
  return (
    <button
      type="button"
      onClick={onPress}
      className="flex w-full cursor-pointer flex-col gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*16)] p-[calc(var(--u)*14)] text-left transition duration-150 hover:brightness-[1.04] active:scale-[0.985]"
      style={{ background: t.card }}
    >
      <span className="flex items-center gap-[calc(var(--u)*7)]" style={{ color }}>
        <FaIcon icon={icon} className="size-[calc(var(--u)*15)]" />
        <span className="flex-1 truncate text-[calc(var(--u)*15)] font-semibold">{label}</span>
        {side && (
          <span className="text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
            {side}
          </span>
        )}
        <span className="flex" style={{ color: t.muted }}>
          <FaIcon icon={faChevronRight} className="size-[calc(var(--u)*11)]" />
        </span>
      </span>
      {children}
    </button>
  );
}

/** Big number with its unit, the way Health reads values. */
export function BigValue({ value, unit, small = false }: { value: string; unit: string; small?: boolean }) {
  const t = useSettingsTheme();
  return (
    <span className="flex items-baseline gap-[calc(var(--u)*4)]">
      <span className={small ? "text-[calc(var(--u)*22)] font-bold tabular-nums" : "text-[calc(var(--u)*30)] leading-none font-bold tabular-nums"} style={{ color: t.text }}>
        {value}
      </span>
      <span className="text-[calc(var(--u)*14)] font-semibold" style={{ color: t.muted }}>
        {unit}
      </span>
    </span>
  );
}

/** Small bar chart inside a card (today's hours). */
export function MiniBars({ values, color }: { values: number[]; color: string }) {
  const top = Math.max(1, ...values);
  return (
    <span className="flex h-[calc(var(--u)*36)] w-[calc(var(--u)*120)] items-end gap-[calc(var(--u)*1.5)]">
      {values.map((v, i) => (
        <GrowBar key={i} index={i} className="min-w-0 flex-1 rounded-[calc(var(--u)*1.5)]" style={{ height: `${Math.max(4, (v / top) * 100)}%`, background: color, opacity: v > 0 ? 1 : 0.18 }} />
      ))}
    </span>
  );
}

function RingStat({ label, color, value, goal, unit }: { label: string; color: string; value: number; goal: number; unit: string }) {
  return (
    <span className="flex flex-col">
      <span className="text-[calc(var(--u)*13)] font-semibold" style={{ color }}>
        {label}
      </span>
      <span className="text-[calc(var(--u)*19)] leading-[calc(var(--u)*23)] font-bold tabular-nums" style={{ color }}>
        {value}/{goal}
        <span className="pl-[calc(var(--u)*3)] text-[calc(var(--u)*12)] font-semibold">{unit}</span>
      </span>
    </span>
  );
}

/** Activity: the three rings with Move, Exercise and Stand against their goals. */
export function ActivityCard({ today, goals, onPress, icon }: { today: HealthDay; goals: HealthGoals; onPress: () => void; icon: IconDefinition }) {
  const lang = useLang();
  const stand = standCount(today.standHours);
  return (
    <HealthCard icon={icon} label={lang("UI_HEALTH_ACTIVITY")} color={RING.move} side={lang("UI_HEALTH_TODAY")} onPress={onPress}>
      <span className="flex items-center gap-[calc(var(--u)*18)]">
        <ActivityRings move={today.kcal / goals.move} exercise={today.exercise / goals.exercise} stand={stand / goals.stand} size={104} width={14} />
        <span className="flex flex-col gap-[calc(var(--u)*4)]">
          <RingStat label={lang("UI_HEALTH_MOVE")} color={RING.move} value={today.kcal} goal={goals.move} unit={lang("UI_HEALTH_UNIT_KCAL")} />
          <RingStat label={lang("UI_HEALTH_EXERCISE")} color={RING.exercise} value={today.exercise} goal={goals.exercise} unit={lang("UI_HEALTH_UNIT_MIN")} />
          <RingStat label={lang("UI_HEALTH_STAND")} color={RING.stand} value={stand} goal={goals.stand} unit={lang("UI_HEALTH_UNIT_HR")} />
        </span>
      </span>
    </HealthCard>
  );
}

/** Heart rate: the live beat (a pulsing heart) and today's resting rate. */
export function HeartCard({ heartRate, today, onPress }: { heartRate: number; today: HealthDay; onPress: () => void }) {
  const lang = useLang();
  const anim = useAnim();
  const t = useSettingsTheme();
  const period = heartRate > 0 ? 60 / heartRate : 1;
  const hours = (today.hours ?? []).map((h) => (h.c ? Math.round(h.a / h.c) : 0));
  return (
    <HealthCard icon={faHeart} label={lang("UI_HEALTH_HEART")} color={HEART_TINT} side={lang("UI_HEALTH_NOW")} onPress={onPress}>
      <span className="flex items-end justify-between">
        <span className="flex flex-col gap-[calc(var(--u)*6)]">
          <span className="flex items-center gap-[calc(var(--u)*8)]">
            <motion.span
              className="flex"
              style={{ color: HEART_TINT }}
              animate={heartRate > 0 && anim.dur(1) > 0 ? { transform: ["scale(1)", "scale(1.22)", "scale(1)"] } : undefined}
              transition={{ duration: Math.min(0.5, period * 0.6), repeat: Infinity, repeatDelay: Math.max(0, period - Math.min(0.5, period * 0.6)) }}
            >
              <FaIcon icon={faHeart} className="size-[calc(var(--u)*20)]" />
            </motion.span>
            <BigValue value={heartRate > 0 ? String(heartRate) : "--"} unit={lang("UI_HEALTH_UNIT_BPM")} />
          </span>
          <span className="text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
            {lang("UI_HEALTH_RESTING")} {today.hrRest > 0 ? `${today.hrRest} ${lang("UI_HEALTH_UNIT_BPM")}` : "--"}
          </span>
        </span>
        <MiniBars values={hours} color={HEART_TINT} />
      </span>
    </HealthCard>
  );
}
