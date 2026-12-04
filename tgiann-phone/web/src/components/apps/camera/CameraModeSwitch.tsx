import { motion } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useSlidingThumb } from "@/hooks/useSlidingThumb";
import { cn } from "@/lib/utils";
import { CAMERA_MODES, type CameraMode } from "@/components/apps/camera/cameraModes";

const LABEL_KEYS: Record<CameraMode, string> = {
  square: "UI_CAM_SQUARE",
  photo: "UI_CAM_PHOTO",
  video: "UI_CAM_VIDEO",
};

interface Props {
  mode: CameraMode;
  /** Modes on offer (a capture request can allow only photos or only video). */
  modes?: readonly CameraMode[];
  locked: boolean;
  onChange: (mode: CameraMode) => void;
}

export default function CameraModeSwitch({
  mode,
  modes = CAMERA_MODES,
  locked,
  onChange,
}: Props) {
  const t = useLang();
  const anim = useAnim();
  const labels = modes.map((m) => t(LABEL_KEYS[m]));
  const { register, rect } = useSlidingThumb<CameraMode>(
    mode,
    `camera:${labels.join("|")}`,
  );

  return (
    <div className="absolute inset-x-0 top-[calc(var(--u)*106)] flex items-start justify-center gap-[calc(var(--u)*43)]">
      {rect && (
        <motion.span
          aria-hidden
          initial={false}
          animate={{ x: rect.x, width: rect.width }}
          transition={anim.bankThumb.transition}
          style={{ bottom: 0 }}
          className="absolute left-0 h-[calc(var(--u)*3)] rounded-full bg-[#2ea6ff]"
        />
      )}
      {modes.map((m, i) => (
        <button
          key={m}
          ref={register(m)}
          onClick={() => !locked && onChange(m)}
          className={cn(
            "flex cursor-pointer flex-col items-center gap-[calc(var(--u)*4)] p-0 text-[calc(var(--u)*16)] font-semibold leading-[calc(var(--u)*20)] transition-colors duration-150 [text-shadow:0_calc(var(--u)*1)_calc(var(--u)*8)_rgba(0,0,0,0.7)]",
            mode === m ? "text-[#2ea6ff]" : "text-white",
          )}
        >
          {labels[i]}
          <span className="h-[calc(var(--u)*3)] w-full" />
        </button>
      ))}
    </div>
  );
}
