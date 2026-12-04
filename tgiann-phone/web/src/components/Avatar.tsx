import { UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import RemoteImage from "@/components/RemoteImage";

const GRADIENTS = [
  "linear-gradient(180deg, #20aefe 0%, #0089ff 100%)",
  "linear-gradient(180deg, #ff7ab5 0%, #ff2d55 100%)",
  "linear-gradient(180deg, #ffd60a 0%, #ff9500 100%)",
  "linear-gradient(180deg, #64d97b 0%, #34c759 100%)",
  "linear-gradient(180deg, #b28dff 0%, #5856d6 100%)",
  "linear-gradient(180deg, #6ee2f5 0%, #35a9dc 100%)",
];

interface AvatarProps {
  /** Image url; empty/broken urls fall back to the initial. */
  src?: string | null;
  name?: string | null;
  /** Initial letter size in u units (scale with the avatar diameter). */
  initialSize?: number;
  className?: string;
}

/** Round avatar with an initial fallback — the name picks a stable gradient. */
export default function Avatar({ src, name, initialSize = 20, className }: AvatarProps) {
  const label = (name ?? "").trim();
  const initial = label ? label.charAt(0).toUpperCase() : "?";
  let hash = 0;
  for (let i = 0; i < label.length; i++) hash = (hash * 31 + label.charCodeAt(i)) | 0;
  const gradient = GRADIENTS[Math.abs(hash) % GRADIENTS.length];

  // Raw numbers and other non-name labels get a person glyph instead of "(" etc.
  const isLetter = /\p{L}/u.test(initial);

  const initialBadge = (
    <span
      className={cn("flex items-center justify-center rounded-full font-semibold text-white", className)}
      style={{ background: gradient, fontSize: `calc(var(--u) * ${initialSize})` }}
    >
      {isLetter ? (
        initial
      ) : (
        <UserRound
          fill="currentColor"
          strokeWidth={0}
          style={{ width: `calc(var(--u) * ${Math.round(initialSize * 1.15)})` }}
        />
      )}
    </span>
  );

  return <RemoteImage src={src} fallback={initialBadge} className={cn("rounded-full object-cover", className)} />;
}
