import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";

export const VOICE_RED = "#fd5068";

interface RecordButtonProps {
  /** A capture is running: the dot becomes a stop square. */
  recording?: boolean;
  disabled?: boolean;
  onPress: () => void;
  className?: string;
}

/** White disc with the red record dot (Figma 36:961). Morphs into a stop square while recording. */
export default function RecordButton({ recording = false, disabled = false, onPress, className }: RecordButtonProps) {
  const anim = useAnim();
  return (
    <button
      onClick={onPress}
      disabled={disabled}
      className={cn(
        "flex size-[calc(var(--u)*44)] shrink-0 cursor-pointer items-center justify-center rounded-full bg-white transition duration-150 hover:brightness-95 active:scale-92 disabled:cursor-default disabled:opacity-50",
        className
      )}
      style={{ boxShadow: "0 calc(var(--u)*4) calc(var(--u)*14) rgba(0,0,0,0.14)" }}
    >
      <motion.span
        className="block size-[calc(var(--u)*18)] bg-[#fd5068]"
        initial={false}
        animate={{ clipPath: recording ? "inset(calc(var(--u) * 1) round calc(var(--u) * 4))" : "inset(calc(var(--u) * 0) round calc(var(--u) * 9))" }}
        transition={{ duration: anim.dur(0.2), ease: "easeOut" }}
      />
    </button>
  );
}
