import type { ComponentType } from "react";
import type { LockWidgetProps } from "@/components/lock/widgets/lockWidgetTypes";
import WeatherLockWidget from "@/components/lock/widgets/WeatherLockWidget";
import AlarmLockWidget from "@/components/lock/widgets/AlarmLockWidget";
import CalendarLockWidget from "@/components/lock/widgets/CalendarLockWidget";
import WorldClockLockWidget from "@/components/lock/widgets/WorldClockLockWidget";
import NotifsLockWidget from "@/components/lock/widgets/NotifsLockWidget";
import { ActivityLockWidget, HeartLockWidget, StepsLockWidget } from "@/components/lock/widgets/HealthLockWidgets";

/** Renderer of each lock widget id (sizes and names live in lib/lockWidgets). */
export const LOCK_WIDGET_VIEWS: Record<string, ComponentType<LockWidgetProps>> = {
  weather: WeatherLockWidget,
  alarm: AlarmLockWidget,
  calendar: CalendarLockWidget,
  worldclock: WorldClockLockWidget,
  notifs: NotifsLockWidget,
  activity: ActivityLockWidget,
  steps: StepsLockWidget,
  heart: HeartLockWidget,
};
