import { useRef, useState, type ReactNode } from "react";
import { MarqueeText } from "@/components/common/MarqueeText";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FaIcon } from "@/components/ui/FaIcon";
import Tooltip from "@/components/Tooltip";
import { cn } from "@/lib/utils";
import { motion } from "motion/react";
import { TgiGlass } from "@/components/glass/TgiGlass";

export const TILE_BG = "rgba(255,255,255,0.14)";
/** Tile glass blur in u, on top of the already frosted TGI Panel backdrop. */
const TILE_BLUR = 10;
/** Tiles fade themselves: opacity on the grid above them would cut their backdrop off. */
const TILE_FADE = { hidden: { opacity: 0 }, shown: { opacity: 1 } };
const PRESS = "transition-[transform,background-color,translate,scale,rotate] duration-150 active:scale-94";

/** Round on/off button (flight, DND...): white when on with the colour icon, glass when off. */
export function CcToggle({
  icon,
  label,
  on,
  color,
  onChange,
}: {
  icon: IconDefinition;
  label: string;
  on: boolean;
  color: string;
  onChange: (on: boolean) => void;
}) {
  return (
    <Tooltip label={label} side="bottom">
      <button
        type="button"
        aria-label={label}
        aria-pressed={on}
        onClick={() => onChange(!on)}
        className={cn("glass-rim relative flex size-[calc(var(--u)*58)] cursor-pointer items-center justify-center rounded-full", PRESS)}
        style={{ background: on ? color : TILE_BG, color: "#ffffff" }}
      >
        <FaIcon icon={icon} className="size-[calc(var(--u)*22)]" />
      </button>
    </Tooltip>
  );
}

/** Wide tile with an icon, a title and a state line. */
export function CcWide({
  icon,
  title,
  text,
  on,
  color,
  onClick,
  disabled,
}: {
  icon: IconDefinition;
  title: string;
  text: string;
  on: boolean;
  color: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <TgiGlass
      as={motion.button}
      blur={TILE_BLUR}
      enabled={!on}
      rim
      variants={TILE_FADE}
      type="button"
      onClick={onClick}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      disabled={disabled}
      aria-pressed={on}
      className={cn(
        "col-span-2 flex h-[calc(var(--u)*72)] cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*24)] px-[calc(var(--u)*14)] text-left disabled:cursor-default disabled:opacity-50",
        PRESS,
      )}
      style={{ background: on ? "#ffffff" : TILE_BG }}
    >
      <span
        className="flex size-[calc(var(--u)*40)] shrink-0 items-center justify-center rounded-full text-white"
        style={{ background: on ? color : "rgba(255,255,255,0.18)" }}
      >
        <FaIcon icon={icon} className="size-[calc(var(--u)*17)]" />
      </span>
      <span className="min-w-0 flex-1">
        <span style={{ color: on ? "#000000" : "#ffffff" }}>
          <MarqueeText text={title} hovered={hovered} className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)] font-semibold" />
        </span>
        <span style={{ color: on ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.6)" }}>
          <MarqueeText text={text} hovered={hovered} className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" />
        </span>
      </span>
    </TgiGlass>
  );
}

/** Square tile: opens an app, or toggles something when `on` is given (white while on). */
export function CcShortcut({ icon, label, onClick, on }: { icon: IconDefinition; label: string; onClick: () => void; on?: boolean }) {
  return (
    <Tooltip label={label} side="bottom">
      <TgiGlass
        as={motion.button}
        blur={TILE_BLUR}
        rim
        variants={TILE_FADE}
        type="button"
        aria-label={label}
        aria-pressed={on}
        enabled={!on}
        onClick={onClick}
        className={cn("flex aspect-square w-full cursor-pointer items-center justify-center rounded-[calc(var(--u)*24)]", PRESS)}
        style={{ background: on ? "#ffffff" : TILE_BG, color: on ? "#ff9f0a" : "#ffffff" }}
      >
        <FaIcon icon={icon} className="size-[calc(var(--u)*24)]" />
      </TgiGlass>
    </Tooltip>
  );
}

/** Tall slider (brightness, volume): drag or click anywhere on it, the wheel nudges it. */
export function CcSlider({
  icon,
  label,
  value,
  onChange,
  onCommit,
}: {
  icon: IconDefinition;
  label: string;
  value: number;
  onChange: (value: number) => void;
  onCommit: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const at = (clientY: number) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return value;
    return Math.min(1, Math.max(0, (rect.bottom - clientY) / rect.height));
  };
  return (
    <TgiGlass
      as={motion.div}
      blur={TILE_BLUR}
      rim
      variants={TILE_FADE}
      ref={box}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragging.current = true;
        onChange(at(e.clientY));
      }}
      onPointerMove={(e) => dragging.current && onChange(at(e.clientY))}
      onPointerUp={() => {
        dragging.current = false;
        onCommit();
      }}
      onWheel={(e) => {
        onChange(Math.min(1, Math.max(0, value + (e.deltaY < 0 ? 0.05 : -0.05))));
        onCommit();
      }}
      className="relative row-span-2 h-full min-h-[calc(var(--u)*150)] cursor-pointer touch-none overflow-hidden rounded-[calc(var(--u)*24)] [--bb-r:calc(var(--u)*24)]"
      style={{ background: TILE_BG }}
    >
      <div className="absolute inset-0 origin-bottom bg-white" style={{ transform: `scaleY(${value})` }} />
      <span className="absolute inset-x-0 bottom-[calc(var(--u)*16)] flex justify-center" style={{ color: value > 0.18 ? "#8e8e93" : "#ffffff" }}>
        <FaIcon icon={icon} className="size-[calc(var(--u)*20)]" />
      </span>
    </TgiGlass>
  );
}

export function CcGroup({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <TgiGlass
      as={motion.div}
      blur={TILE_BLUR}
      rim
      variants={TILE_FADE}
      className={cn("grid grid-cols-2 place-items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*24)] p-[calc(var(--u)*12)] [--bb-r:calc(var(--u)*24)]", className)}
      style={{ background: TILE_BG }}
    >
      {children}
    </TgiGlass>
  );
}
