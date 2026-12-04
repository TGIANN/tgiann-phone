import { cn } from "@/lib/utils";
import GlassButton from "@/components/GlassButton";
import { useWallpaperGlass } from "@/hooks/useWallpaperGlass";
import { boxGlassPos } from "@/lib/wallpaperGlass";

const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Keypad placement in Screen-box units, for fake glass keys over the bare wallpaper. */
export interface KeypadGlassBox {
  x: number;
  y: number;
  w: number;
}

interface KeypadButtonProps {
  digit: number;
  onPress: (digit: number) => void;
  small?: boolean;
  glassPos?: string;
  glassLayers?: string[] | null;
  noBlur?: boolean;
}

export function KeypadButton({ digit, onPress, small = false, glassPos, glassLayers, noBlur }: KeypadButtonProps) {
  return (
    <GlassButton size={small ? 64 : 80} onPress={() => onPress(digit)} glassPos={glassPos} glassLayers={glassLayers} noBlur={noBlur}>
      <span
        className={cn(
          "font-medium text-white",
          small
            ? "text-[calc(var(--u)*28)] leading-[calc(var(--u)*34)]"
            : "text-[calc(var(--u)*36)] leading-[calc(var(--u)*42)]"
        )}
      >
        {digit}
      </span>
    </GlassButton>
  );
}

/** Screen-box background-position of every key, from the grid geometry (3 columns, key size, gaps). */
function keyGlassPositions(box: KeypadGlassBox, size: number, gap: number): Map<number, string> {
  const colW = (box.w - 2 * gap) / 3;
  const pitch = size + gap;
  const out = new Map<number, string>();
  KEYS.forEach((digit, i) => {
    out.set(digit, boxGlassPos(box.x + (i % 3) * (colW + gap) + (colW - size) / 2, box.y + Math.floor(i / 3) * pitch));
  });
  out.set(0, boxGlassPos(box.x + (box.w - size) / 2, box.y + 3 * pitch));
  return out;
}

interface KeypadProps {
  onDigit: (digit: number) => void;
  small?: boolean;
  /** Keys sit on the bare wallpaper at this box: fake glass instead of backdrop-blur. */
  glassBox?: KeypadGlassBox;
}

/** 3x4 numeric keypad (1-9 + centered 0), shared by the pin screen and setup. */
export default function Keypad({ onDigit, small = false, glassBox }: KeypadProps) {
  const glass = useWallpaperGlass();
  const size = small ? 64 : 80;
  const gap = small ? 18 : 28;
  const positions = glassBox ? keyGlassPositions(glassBox, size, gap) : null;
  const keyProps = (digit: number) => ({ digit, onPress: onDigit, small, glassPos: positions?.get(digit), glassLayers: glass, noBlur: !glassBox });
  return (
    <div
      className={cn(
        "flex flex-col items-center",
        small ? "gap-[calc(var(--u)*18)]" : "gap-[calc(var(--u)*28)]"
      )}
    >
      <div
        className={cn(
          "grid w-full grid-cols-3 justify-items-center",
          small ? "gap-[calc(var(--u)*18)]" : "gap-[calc(var(--u)*28)]"
        )}
      >
        {KEYS.map((digit) => (
          <KeypadButton key={digit} {...keyProps(digit)} />
        ))}
      </div>
      <KeypadButton {...keyProps(0)} />
    </div>
  );
}
