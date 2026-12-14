import { useSocialTheme } from "@/components/social/socialTheme";
import CommonSegmented from "@/components/common/Segmented";

interface SegmentedProps<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  /** "pill": equal segments in a track with a sliding fill. "underline": tab labels with a sliding accent bar (profile tabs). */
  variant?: "pill" | "underline";
  accent?: string;
  track?: string;
  text?: string;
  activeText?: string;
  className?: string;
}

/** Social skin of the shared segmented control. */
export default function Segmented<T extends string>({ value, options, onChange, variant = "pill", accent, track, text, activeText, className }: SegmentedProps<T>) {
  const t = useSocialTheme();
  const underline = variant === "underline";
  const theme = { track: track ?? t.input, thumb: accent ?? t.accent, text: text ?? t.muted, activeText: activeText ?? (underline ? t.text : "#ffffff"), divider: t.divider };
  return <CommonSegmented value={value} options={options} onChange={onChange} variant={variant} theme={theme} className={className} />;
}
