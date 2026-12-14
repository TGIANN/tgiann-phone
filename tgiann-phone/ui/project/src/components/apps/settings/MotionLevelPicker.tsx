import { Zap, Gauge, Ban } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import type { MotionLevel } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, RadioMark } from "@/components/apps/settings/parts";
import { cn } from "@/lib/utils";

const LEVELS: { id: MotionLevel; icon: typeof Zap; labelKey: string; subKey: string }[] = [
  { id: "full", icon: Zap, labelKey: "UI_SETUP_MOTION_FULL", subKey: "UI_SETUP_MOTION_FULL_SUB" },
  { id: "reduced", icon: Gauge, labelKey: "UI_SETUP_MOTION_REDUCED", subKey: "UI_SETUP_MOTION_REDUCED_SUB" },
  { id: "off", icon: Ban, labelKey: "UI_SETUP_MOTION_OFF", subKey: "UI_SETUP_MOTION_OFF_SUB" },
];

/** Looping tile wave replayed with the selected level's feel. */
function MotionDemo({ level, height }: { level: MotionLevel; height: number }) {
  const t = useSettingsTheme();
  const tileClass =
    level === "full" ? "motion-demo-tile-full" : level === "reduced" ? "motion-demo-tile-reduced" : "motion-demo-tile-off";
  return (
    <div className="flex items-center justify-center rounded-[calc(var(--u)*14)]" style={{ height: `calc(var(--u) * ${height})`, background: t.card }}>
      <div key={level} className="grid grid-cols-4 gap-[calc(var(--u)*14)]">
        {Array.from({ length: 8 }, (_, i) => (
          <span
            key={i}
            className={cn("size-[calc(var(--u)*30)] rounded-[calc(var(--u)*8)]", tileClass)}
            style={{ animationDelay: `${(i % 4) * 0.16 + Math.floor(i / 4) * 0.08}s`, background: t.divider }}
          />
        ))}
      </div>
    </div>
  );
}

interface MotionLevelPickerProps {
  onChange: (level: MotionLevel) => void;
  /** Height of the live preview in u. */
  demoHeight?: number;
  /** Explanation under the preview (Settings shows it, setup has its own subtitle). */
  showHint?: boolean;
}

/** Motion level preview + radio list, shared by Settings > Animations and the setup wizard. */
export default function MotionLevelPicker({ onChange, demoHeight = 140, showHint = true }: MotionLevelPickerProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const level = useAppSelector((s) => s.settings.motionLevel);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)]">
      <MotionDemo level={level} height={demoHeight} />
      {showHint && (
        <p className="px-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
          {lang("UI_SET_MOTION_PREVIEW_DESC")}
        </p>
      )}
      <Card>
        {LEVELS.map(({ id, icon: Icon, labelKey, subKey }, i) => (
          <div key={id} className="relative">
            <button
              onClick={() => onChange(id)}
              className="flex min-h-[calc(var(--u)*60)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] py-[calc(var(--u)*10)] outline-none transition duration-150 active:opacity-60"
            >
              <span
                className={cn(
                  "flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full",
                  id === "full" ? "bg-[#0089ff]" : id === "reduced" ? "bg-[#ff9500]" : "bg-[#8e8e93]"
                )}
              >
                <Icon className="w-[calc(var(--u)*17)] text-white" strokeWidth={2.2} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col items-start gap-[calc(var(--u)*2)] text-left">
                <span className="text-[calc(var(--u)*15)] font-medium leading-[calc(var(--u)*20)]" style={{ color: t.text }}>
                  {lang(labelKey)}
                </span>
                <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
                  {lang(subKey)}
                </span>
              </span>
              <RadioMark selected={level === id} />
            </button>
            {i < LEVELS.length - 1 && <div className="absolute inset-x-0 bottom-0 h-px" style={{ background: t.divider }} />}
          </div>
        ))}
      </Card>
    </div>
  );
}
