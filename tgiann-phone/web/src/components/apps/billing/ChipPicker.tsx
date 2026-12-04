import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useSlidingThumb } from "@/hooks/useSlidingThumb";
import { cn } from "@/lib/utils";

export interface ChipOption {
  key: string;
  label: string;
  icon?: LucideIcon;
}

/** Wrapping chip row with one measured green pill that slides to the selected chip. */
export default function ChipPicker({ options, value, onChange, className }: { options: ChipOption[]; value: string | null; onChange: (key: string) => void; className?: string }) {
  const anim = useAnim();
  const { register, rect } = useSlidingThumb<string>(value, `chips:${options.map((option) => `${option.key}:${option.label}`).join("|")}`);

  return (
    <div className={cn("relative flex flex-wrap gap-[calc(var(--u)*8)]", className)}>
      {rect && (
        <motion.span
          aria-hidden
          initial={false}
          animate={{ x: rect.x, y: rect.y, width: rect.width, height: rect.height }}
          transition={anim.bankThumb.transition}
          className="absolute top-0 left-0 rounded-full bg-[#36ff9f]"
        />
      )}
      {options.map((option) => {
        const active = option.key === value;
        const Icon = option.icon;
        return (
          <button
            key={option.key}
            ref={register(option.key)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.key)}
            className={cn("relative flex h-[calc(var(--u)*36)] max-w-full cursor-pointer items-center gap-[calc(var(--u)*7)] rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*14)] leading-none font-medium transition-colors duration-200", active ? "text-[#171717]" : "bg-[#212121] text-white hover:bg-[#2a2a2a]")}
          >
            {Icon && <Icon className="relative size-[calc(var(--u)*15)] shrink-0" strokeWidth={2.2} />}
            <span className="relative truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
