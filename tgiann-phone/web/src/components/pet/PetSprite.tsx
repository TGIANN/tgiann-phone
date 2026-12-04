import type { CSSProperties } from "react";
import { SPECIES, type PetAnim, type PetDef } from "@/lib/pets";
import { u } from "@/components/pulseGeometry";

interface PetSpriteProps {
  pet: PetDef;
  anim: PetAnim;
  /** Sprites face left; 1 mirrors them to face right. */
  facing?: -1 | 1;
  /** Phone units per sprite pixel, the species default otherwise. */
  scale?: number;
  className?: string;
}

/** One pet animation as a CSS sprite loop: a single style change per animation, so mirrors and the renderer stay quiet. */
export default function PetSprite({
  pet,
  anim,
  facing = -1,
  scale,
  className,
}: PetSpriteProps) {
  const sheet = SPECIES[pet.species];
  const s = scale ?? sheet.scale;
  const frames = sheet.anims[anim];
  const total = Math.max(...Object.values(sheet.anims).flat()) + 1;
  const step = sheet.cellW * s;
  const style: CSSProperties & Record<`--${string}`, string> = {
    width: u(step),
    height: u(sheet.cellH * s),
    backgroundImage: `url("${pet.src}")`,
    backgroundSize: `${u(total * step)} ${u(sheet.cellH * s)}`,
    backgroundRepeat: "no-repeat",
    backgroundPositionX: u(-frames[0] * step),
    imageRendering: "pixelated",
    transform: facing === 1 ? "scaleX(-1)" : undefined,
  };
  if (frames.length > 1) {
    style["--pet-from"] = u(-frames[0] * step);
    style["--pet-to"] = u(-(frames[0] + frames.length) * step);
    style.animation = `pet-strip ${frames.length / sheet.fps[anim]}s steps(${frames.length}) infinite`;
  }
  return <div key={anim} className={className} style={style} />;
}
