import type { Ref } from "react";
import RemoteImage from "@/components/RemoteImage";
import { cn } from "@/lib/utils";

interface VehicleImageProps {
  src: string;
  /** Silhouette colour when the image is missing. */
  tone: string;
  className?: string;
  imgRef?: Ref<HTMLDivElement>;
}

/** Side-profile car drawn when tgiann-vehicle-images has no picture of the model. */
function Silhouette({ tone }: { tone: string }) {
  return (
    <svg viewBox="0 0 200 84" className="size-full" aria-hidden>
      <path
        fill={tone}
        fillOpacity={0.55}
        d="M8 56c0-8 5-13 15-15l34-6c11-11 27-17 46-17h24c16 0 27 6 38 16l19 4c8 2 12 7 12 14v6c0 3-2 4-5 4h-12a17 17 0 0 0-34 0H61a17 17 0 0 0-34 0H12c-3 0-4-2-4-5Z"
      />
      <path fill={tone} fillOpacity={0.22} d="M68 37c9-9 21-13 35-13h13l2 13Zm56 0-2-13h5c12 0 21 4 29 13Z" />
      <circle cx="44" cy="68" r="12.5" fill={tone} fillOpacity={0.75} />
      <circle cx="161" cy="68" r="12.5" fill={tone} fillOpacity={0.75} />
      <circle cx="44" cy="68" r="5" fill={tone} fillOpacity={0.3} />
      <circle cx="161" cy="68" r="5" fill={tone} fillOpacity={0.3} />
    </svg>
  );
}

/** tgiann-vehicle-images picture fitted into its box; a silhouette stands in when the file is missing. */
export default function VehicleImage({ src, tone, className, imgRef }: VehicleImageProps) {
  return (
    <div ref={imgRef} className={cn("relative flex items-end justify-center", className)}>
      <RemoteImage src={src} alt="" className="max-h-full max-w-full object-contain" fallback={<Silhouette tone={tone} />} />
    </div>
  );
}
