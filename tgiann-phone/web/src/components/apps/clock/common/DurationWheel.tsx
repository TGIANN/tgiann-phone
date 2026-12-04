import { useLang } from "@/hooks/useLang";
import WheelColumn from "@/components/apps/clock/common/WheelColumn";

interface DurationWheelProps {
  /** Seconds. */
  value: number;
  onChange: (seconds: number) => void;
  color: string;
  rowH?: number;
  size?: number;
}

const COLUMN = "w-[calc(var(--u)*84)]";

/** Hours : minutes : seconds picker (timer length). */
export default function DurationWheel({ value, onChange, color, rowH = 58, size = 48 }: DurationWheelProps) {
  const lang = useLang();
  const h = Math.floor(value / 3600);
  const m = Math.floor((value % 3600) / 60);
  const s = value % 60;
  const colon = (
    <span className="font-light" style={{ color, fontSize: `calc(var(--u) * ${size * 0.66})` }}>
      :
    </span>
  );
  return (
    <div className="flex items-center justify-center gap-[calc(var(--u)*6)]">
      <WheelColumn count={24} value={h} onChange={(v) => onChange(v * 3600 + m * 60 + s)} label={lang("UI_CLOCK_HOURS")} color={color} rowH={rowH} size={size} className={COLUMN} />
      {colon}
      <WheelColumn count={60} value={m} onChange={(v) => onChange(h * 3600 + v * 60 + s)} label={lang("UI_CLOCK_MINUTES")} color={color} rowH={rowH} size={size} className={COLUMN} />
      {colon}
      <WheelColumn count={60} value={s} onChange={(v) => onChange(h * 3600 + m * 60 + v)} label={lang("UI_CLOCK_SECONDS")} color={color} rowH={rowH} size={size} className={COLUMN} />
    </div>
  );
}
