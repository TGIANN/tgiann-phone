import { useRef } from "react";
import { useAnimationFrame } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import type { WidgetProps } from "@/lib/widgets";
import { cn } from "@/lib/utils";
import { useWidgetTheme } from "@/components/home/widgets/widgetTheme";
import ClockFace from "@/components/home/widgets/ClockFace";

/** Real milliseconds per game minute (GTA default). */
const MS_PER_GAME_MINUTE = 2000;

const rotate = (el: SVGGElement | null, deg: number) => el?.setAttribute("transform", `rotate(${deg.toFixed(2)} 50 50)`);

/** Analog game clock: synced by each homeWeather payload, ticks locally in between. */
export default function ClockWidget({ editing }: WidgetProps) {
  const t = useLang();
  const theme = useWidgetTheme();
  const weather = useAppSelector((s) => s.homeWidgets.weather);
  const syncedAt = useAppSelector((s) => s.homeWidgets.syncedAt);
  const hourRef = useRef<SVGGElement>(null);
  const minuteRef = useRef<SVGGElement>(null);
  const secondRef = useRef<SVGGElement>(null);

  useAnimationFrame(() => {
    const now = new Date();
    const minutes = weather
      ? weather.hour * 60 + weather.minute + (performance.now() - syncedAt) / MS_PER_GAME_MINUTE
      : now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    rotate(hourRef.current, ((minutes / 60) % 12) * 30);
    rotate(minuteRef.current, (minutes % 60) * 6);
    rotate(secondRef.current, ((now.getSeconds() + now.getMilliseconds() / 1000) % 60) * 6);
  });

  return (
    <div className={cn("flex size-full items-center justify-center select-none", editing && "pointer-events-none")} style={{ background: theme.bg }}>
      <ClockFace city={t("UI_WIDGET_WEATHER_CITY")} ring={theme.faceRing} hourRef={hourRef} minuteRef={minuteRef} secondRef={secondRef} />
    </div>
  );
}
