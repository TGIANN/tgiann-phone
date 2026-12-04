import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useBlurFx } from "@/hooks/useBlurFx";
import { glassFill } from "@/lib/wallpaperGlass";
import { TgiGlass } from "@/components/glass/TgiGlass";

/* Plain glass: a neutral smoked body and one thin light rim, no tint or glow. */
const BODY_TINT = "rgba(255,255,255,0.14)";
const BODY_SOLID = "rgba(44,46,52,0.92)";
const RIM = "inset 0 0 0 calc(var(--u) * 0.75) rgba(255,255,255,0.16)";

function fakeGlassBody(
  active: boolean | undefined,
  activeBg: string | undefined,
  layers: string[] | null,
  pos: string,
): CSSProperties {
  if (active) {
    return {
      backgroundColor: activeBg ?? "#0089ff",
      backgroundImage: "none",
      backgroundSize: undefined,
      backgroundPosition: undefined,
      backgroundRepeat: undefined,
    };
  }
  return glassFill(layers, BODY_TINT, BODY_SOLID, pos);
}

interface GlassButtonProps {
  /** Icon asset drawn at 24u; use children for custom content instead. */
  icon?: string;
  children?: ReactNode;
  onPress?: () => void;
  /** Right click. */
  onContextMenu?: (e: MouseEvent) => void;
  active?: boolean;
  /** Background while active (default blue). */
  activeBg?: string;
  /** Diameter in u units. */
  size?: number;
  /** "glass" = frosted dark (default), "white" = solid white with dark content. */
  variant?: "glass" | "white";
  /** Rotates the icon/content (device-orientation counter-spin), degrees. */
  contentRotation?: number;
  className?: string;
  /** Opt-in fake glass for buttons on the bare wallpaper: wallpaper-box offset (background-position); replaces backdrop-blur. */
  glassPos?: string;
  /** Pre-blurred wallpaper layers from useWallpaperGlass, used with glassPos; null paints the no-blur tint. */
  glassLayers?: string[] | null;
  /** Sits on a solid background: skip the backdrop-blur layer, the look is identical. */
  noBlur?: boolean;
}

/** Frosted round button (camera, gallery, media overlays, back buttons). */
export default function GlassButton({
  icon,
  children,
  onPress,
  onContextMenu,
  active,
  activeBg,
  size = 44,
  variant = "glass",
  contentRotation = 0,
  className,
  glassPos,
  glassLayers = null,
  noBlur = false,
}: GlassButtonProps) {
  const white = variant === "white" && !active;
  const blurFx = useBlurFx();
  const fake = glassPos !== undefined;
  const spin = {
    transform: `rotate(${contentRotation}deg)`,
    transition: "transform 300ms ease-out",
  };
  return (
    <button
      onClick={onPress}
      onContextMenu={onContextMenu}
      style={{
        width: `calc(var(--u) * ${size})`,
        height: `calc(var(--u) * ${size})`,
        color: white ? "rgba(17,17,17,1)" : "#ffffff",
      }}
      className={cn(
        "relative flex shrink-0 cursor-pointer items-center justify-center rounded-full p-0 transition duration-150 active:scale-92",
        className,
      )}
    >
      <TgiGlass
        as="span"
        blur={17.5}
        rim={false}
        enabled={!white && !fake && !noBlur}
        className={cn("absolute inset-0 rounded-[inherit]")}
        style={
          white
            ? { background: "#ffffff" }
            : {
                ...({ "--bb-r": "9999px" } as CSSProperties),
                ...(fake
                  ? fakeGlassBody(active, activeBg, glassLayers, glassPos)
                  : { background: active ? (activeBg ?? "#0089ff") : blurFx ? BODY_TINT : BODY_SOLID }),
                boxShadow: active ? undefined : RIM,
              }
        }
      />
      <span
        className={cn(
          "absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-100 hover:opacity-100",
          white ? "bg-black/5" : "bg-white/10",
        )}
      />
      {icon ? (
        <img
          src={icon}
          alt=""
          className="pointer-events-none relative w-[calc(var(--u)*24)] select-none"
          style={spin}
          draggable={false}
        />
      ) : (
        <span
          className="pointer-events-none relative flex items-center justify-center"
          style={spin}
        >
          {children}
        </span>
      )}
    </button>
  );
}
