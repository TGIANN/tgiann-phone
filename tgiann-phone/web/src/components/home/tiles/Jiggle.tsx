import type { CSSProperties, ReactNode } from "react";

interface JiggleProps {
  seed: string;
  on: boolean;
  /** Widgets wobble less. */
  small?: boolean;
  /** Rotation pivot inside the box, screen units. */
  originX: number;
  originY: number;
  children: ReactNode;
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Edit-mode wobble: rotation and a small bob on two nested layers that carry no other transform. */
export default function Jiggle({ seed, on, small, originX, originY, children }: JiggleProps) {
  if (!on) return <div className="absolute inset-0">{children}</div>;
  const h = hash(seed);
  const rotHalf = 0.13 + (h % 31) / 1000;
  const bobHalf = 0.155 + ((h >>> 5) % 51) / 1000;
  const delay = -((h >>> 11) % 300) / 1000;
  const rot = {
    animation: `home-jiggle-rot ${rotHalf}s ease-in-out ${delay}s infinite alternate`,
    transformOrigin: `calc(var(--u) * ${originX}) calc(var(--u) * ${originY})`,
    "--jig-a": small ? "0.5deg" : "1.2deg",
  } as CSSProperties;
  return (
    <div className="absolute inset-0" style={rot}>
      <div className="absolute inset-0" style={{ animation: `home-jiggle-bob ${bobHalf}s ease-in-out ${delay * 0.7}s infinite alternate` }}>
        {children}
      </div>
    </div>
  );
}
