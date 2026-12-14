import ginger from "@/assets/pets/ginger.webp";
import snow from "@/assets/pets/snow.webp";
import smoke from "@/assets/pets/smoke.webp";
import buddy from "@/assets/pets/buddy.webp";
import goldie from "@/assets/pets/goldie.webp";
import husky from "@/assets/pets/husky.webp";

/* Pulse pets: pixel sprites by Shepardskin (OpenGameArt, CC0), recolored. One strip per pet, frames left to right,
   every sprite faces left. */

export type PetAnim = "idle" | "alert" | "sit" | "sleep" | "walk" | "run";
export type PetSpecies = "cat" | "dog";

export interface SpeciesSheet {
  /** One frame in sprite pixels. */
  cellW: number;
  cellH: number;
  /** Phone units per sprite pixel. */
  scale: number;
  /** Frame indexes of each animation (contiguous). */
  anims: Record<PetAnim, number[]>;
  /** Frames per second of each animation. */
  fps: Record<PetAnim, number>;
}

export const SPECIES: Record<PetSpecies, SpeciesSheet> = {
  cat: {
    cellW: 20,
    cellH: 15,
    scale: 1.35,
    anims: { idle: [0, 1], alert: [2], sit: [3], sleep: [4], walk: [5, 6, 7, 8, 9, 10], run: [11, 12, 13, 14, 15, 16] },
    fps: { idle: 1.5, alert: 1, sit: 1, sleep: 1, walk: 9, run: 14 },
  },
  dog: {
    cellW: 16,
    cellH: 10,
    scale: 1.8,
    anims: {
      idle: [0, 1, 2, 3],
      alert: [4, 5],
      sit: [6, 7, 8, 9, 10, 11],
      sleep: [12],
      walk: [13, 14, 15, 16, 17, 18],
      run: [19, 20, 21, 22, 23, 24],
    },
    fps: { idle: 2.5, alert: 5, sit: 3, sleep: 1, walk: 9, run: 15 },
  },
};

export interface PetDef {
  id: string;
  species: PetSpecies;
  src: string;
}

export const PETS: PetDef[] = [
  { id: "ginger", species: "cat", src: ginger },
  { id: "snow", species: "cat", src: snow },
  { id: "smoke", species: "cat", src: smoke },
  { id: "buddy", species: "dog", src: buddy },
  { id: "goldie", species: "dog", src: goldie },
  { id: "husky", species: "dog", src: husky },
];

export const PET_NAME_MAX = 16;

export const petById = (id: string) => PETS.find((p) => p.id === id) ?? null;

export type PetMood = "happy" | "content" | "lazy" | "sleepy";

/** Mood from today's steps against the step goal and the hour: sleepy at night, lazy on a slow afternoon. */
export function petMood(steps: number, goal: number, hour: number): PetMood {
  if (hour >= 23 || hour < 6) return "sleepy";
  if (goal > 0 && steps >= goal) return "happy";
  if (hour >= 14 && goal > 0 && steps < goal * 0.25) return "lazy";
  return "content";
}
