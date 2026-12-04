/** status bar glyphs drawn at their native point sizes (viewBox = size in u). */

interface IconProps {
  className?: string;
  style?: React.CSSProperties;
}

const BAR_W = 3.4;
const BAR_GAP = 1.8;
const BAR_HEIGHTS = [4.6, 6.9, 9.3, 12];

/** Cellular: four rising bars, 19x12. Bars past `level` are drawn at 0.35 opacity. */
export function SignalIcon({ className, style, level = 4 }: IconProps & { level?: number }) {
  return (
    <svg viewBox="0 0 19 12" className={className} style={style} fill="currentColor">
      {BAR_HEIGHTS.map((h, i) => (
        <rect key={i} x={i * (BAR_W + BAR_GAP)} y={12 - h} width={BAR_W} height={h} rx={1} opacity={i < level ? 1 : 0.35} />
      ))}
    </svg>
  );
}

/** Wi-Fi: dot wedge plus two arcs fanning out from the bottom center, 17x12. */
export function WifiIcon({ className, style }: IconProps) {
  return (
    <svg viewBox="0 0 17 12" className={className} style={style} fill="currentColor">
      <path d="M8.5 2.35c2.37 0 4.54.9 6.18 2.38.2.18.51.17.7-.03l.99-1a.48.48 0 0 0-.01-.7A11.6 11.6 0 0 0 8.5 0 11.6 11.6 0 0 0 .64 3c-.2.18-.2.5-.01.7l.99 1c.19.2.5.21.7.03A9.2 9.2 0 0 1 8.5 2.35Z" />
      <path d="M8.5 6.07c1.33 0 2.56.48 3.51 1.29.2.17.5.16.68-.03l1-1a.48.48 0 0 0-.02-.7A7.6 7.6 0 0 0 8.5 3.67c-1.9 0-3.63.7-4.97 1.86a.48.48 0 0 0-.02.7l1 1c.18.2.48.2.68.03a5.4 5.4 0 0 1 3.31-1.19Z" />
      <path d="M11.08 8.92a.48.48 0 0 0-.03-.7 3.9 3.9 0 0 0-5.1 0 .48.48 0 0 0-.03.7l2.23 2.25c.2.2.5.2.7 0l2.23-2.25Z" />
    </svg>
  );
}

/** Battery: outlined body at 0.35 opacity, level fill, cap. 27x13. */
export function BatteryIcon({ className, style, level = 1, fill, charging = false }: IconProps & { level?: number; fill?: string; charging?: boolean }) {
  const fillW = Math.max(1.5, 21 * Math.min(1, Math.max(0, level)));
  return (
    <svg viewBox="0 0 27 13" className={className} style={style}>
      <rect x="0.5" y="0.5" width="24" height="12" rx="3.8" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.35" />
      <rect x="2" y="2" width={fillW} height="9" rx="2.3" fill={fill ?? "currentColor"} />
      <path d="M25.6 4.3v4.4c.8-.3 1.4-1.1 1.4-2.2s-.6-1.9-1.4-2.2Z" fill="currentColor" opacity="0.4" />
      {charging && <path d="M13.6 1.6 8.6 7.3h3.3l-1.2 4.1 5-5.7h-3.3l1.2-4.1Z" fill="#fff" stroke="#000" strokeOpacity="0.35" strokeWidth="0.5" />}
    </svg>
  );
}

export function PlaneIcon({ className, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor">
      <path transform="rotate(90 12 12)" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
    </svg>
  );
}

export function MoonIcon({ className, style }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor">
      <path d="M12.34 2.02C6.59 1.82 2 6.42 2 12c0 5.52 4.48 10 10 10 3.71 0 6.93-2.02 8.66-5.02-7.51-.25-12.09-8.43-8.32-14.96z" />
    </svg>
  );
}
