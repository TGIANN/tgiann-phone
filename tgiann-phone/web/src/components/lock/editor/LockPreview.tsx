import { useAppSelector } from "@/app/hooks";
import { lockWallpaperDef, type LockScreenConfig } from "@/lib/lockScreen";
import type { WallpaperDef } from "@/lib/wallpapers";
import LockClockFace from "@/components/lock/LockClockFace";
import LockWidgetRow from "@/components/lock/widgets/LockWidgetRow";
import InlineLockWidget from "@/components/lock/widgets/InlineLockWidget";
import zapIcon from "@/assets/icons/zap.svg";
import cameraIcon from "@/assets/icons/camera.svg";

const BLUR = { filter: "blur(calc(var(--u) * 26)) brightness(0.92)", transform: "scale(1.15)" };

export function WallpaperPaint({ def, blur }: { def: WallpaperDef; blur?: boolean }) {
  const look = blur ? BLUR : undefined;
  return def.type === "image" ? (
    <img src={def.src} alt="" draggable={false} className="absolute inset-0 size-full object-cover select-none" style={look} />
  ) : (
    <div className="absolute inset-0" style={{ background: def.bg, ...look }} />
  );
}

function QuickDot({ left, icon, iconClass }: { left: number; icon: string; iconClass: string }) {
  return (
    <span className="absolute top-[calc(var(--u)*760)] flex size-[calc(var(--u)*44)] items-center justify-center rounded-full bg-[rgba(255,255,255,0.18)]" style={{ left: `calc(var(--u) * ${left})` }}>
      <img src={icon} alt="" draggable={false} className={`select-none ${iconClass}`} />
    </span>
  );
}

/** A lock screen at full phone size (390 x 844u): the gallery scales it down, the editor shows it 1:1. */
export default function LockPreview({ lock, quick = true }: { lock: LockScreenConfig; quick?: boolean }) {
  const tgiAvatar = useAppSelector((s) => s.settings.tgiAvatar);
  return (
    <div className="relative h-[calc(var(--u)*844)] w-[calc(var(--u)*390)] overflow-hidden">
      <WallpaperPaint def={lockWallpaperDef(lock, tgiAvatar)} />
      <div className="absolute inset-0 bg-gradient-to-b from-[rgba(22,21,19,0)] to-[rgba(22,21,19,0.5)]" />
      <LockClockFace clock={lock.clock} inline={<InlineLockWidget id={lock.widgets.inline} />} />
      <LockWidgetRow lock={lock} glass={null} />
      {quick && (
        <>
          <QuickDot left={16} icon={zapIcon} iconClass="h-[calc(var(--u)*17)]" />
          <QuickDot left={330} icon={cameraIcon} iconClass="h-[calc(var(--u)*19)]" />
        </>
      )}
    </div>
  );
}
