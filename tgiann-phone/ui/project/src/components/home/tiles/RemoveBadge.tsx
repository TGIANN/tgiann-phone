import { Minus } from "lucide-react";
import Tooltip from "@/components/Tooltip";

interface RemoveBadgeProps {
  label: string;
  onRemove: () => void;
}

/** Edit-mode minus badge; its center sits 4u outside the tile's top-left corner. */
export default function RemoveBadge({ label, onRemove }: RemoveBadgeProps) {
  return (
    <Tooltip label={label} className="absolute -left-[calc(var(--u)*15)] -top-[calc(var(--u)*15)] z-10 flex">
      <button
        type="button"
        aria-label={label}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="flex size-[calc(var(--u)*22)] cursor-pointer items-center justify-center rounded-full bg-[rgba(236,236,242,0.9)] text-[#1c1c1e] shadow-[0_calc(var(--u)*1)_calc(var(--u)*4)_rgba(0,0,0,0.3),inset_0_0_0_calc(var(--u)*0.5)_rgba(255,255,255,0.6)] transition duration-150 outline-none hover:bg-[rgba(255,255,255,0.98)] active:scale-88"
      >
        <Minus className="w-[calc(var(--u)*13)]" strokeWidth={3.2} />
      </button>
    </Tooltip>
  );
}
