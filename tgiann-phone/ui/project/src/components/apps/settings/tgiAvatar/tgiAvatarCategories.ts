import {
  faEye,
  faFaceSmile,
  faFillDrip,
  faGem,
  faGlasses,
  faGripLines,
  faScissors,
  faUser,
  faWandMagicSparkles,
  type IconDefinition,
} from "@fortawesome/free-solid-svg-icons";
import { BG_COLORS, EARRINGS, EYEBROWS, EYES, FEATURES, GLASSES, HAIR_COLORS, HAIRS, MOUTHS, SKIN_COLORS, type TgiAvatar, type TgiAvatarFeature } from "@lib-shared/tgiAvatar/tgiAvatarCode";

/** One editor row: color swatches, face part tiles (null = "none") or the detail toggles. */
export type TgiAvatarBlock =
  | { kind: "colors"; field: "skin" | "hairColor" | "bg"; colors: string[]; label?: string }
  | { kind: "parts"; field: "hair" | "eyes" | "eyebrows" | "mouth" | "glasses" | "earrings"; parts: (string | null)[]; label?: string }
  | { kind: "features"; features: readonly TgiAvatarFeature[] };

export interface TgiAvatarCategory {
  id: string;
  icon: IconDefinition;
  label: string;
  blocks: TgiAvatarBlock[];
}

export const TGI_AVATAR_CATEGORIES: TgiAvatarCategory[] = [
  { id: "skin", icon: faUser, label: "UI_TGI_AVATAR_CAT_SKIN", blocks: [{ kind: "colors", field: "skin", colors: SKIN_COLORS }] },
  {
    id: "hair",
    icon: faScissors,
    label: "UI_TGI_AVATAR_CAT_HAIR",
    blocks: [
      { kind: "colors", field: "hairColor", colors: HAIR_COLORS, label: "UI_TGI_AVATAR_CAT_HAIR_COLOR" },
      { kind: "parts", field: "hair", parts: [...HAIRS, null], label: "UI_TGI_AVATAR_CAT_HAIR" },
    ],
  },
  { id: "eyebrows", icon: faGripLines, label: "UI_TGI_AVATAR_CAT_EYEBROWS", blocks: [{ kind: "parts", field: "eyebrows", parts: EYEBROWS }] },
  { id: "eyes", icon: faEye, label: "UI_TGI_AVATAR_CAT_EYES", blocks: [{ kind: "parts", field: "eyes", parts: EYES }] },
  { id: "mouth", icon: faFaceSmile, label: "UI_TGI_AVATAR_CAT_MOUTH", blocks: [{ kind: "parts", field: "mouth", parts: MOUTHS }] },
  { id: "glasses", icon: faGlasses, label: "UI_TGI_AVATAR_CAT_GLASSES", blocks: [{ kind: "parts", field: "glasses", parts: [null, ...GLASSES] }] },
  { id: "earrings", icon: faGem, label: "UI_TGI_AVATAR_CAT_EARRINGS", blocks: [{ kind: "parts", field: "earrings", parts: [null, ...EARRINGS] }] },
  { id: "features", icon: faWandMagicSparkles, label: "UI_TGI_AVATAR_CAT_FEATURES", blocks: [{ kind: "features", features: FEATURES }] },
  { id: "bg", icon: faFillDrip, label: "UI_TGI_AVATAR_CAT_BG", blocks: [{ kind: "colors", field: "bg", colors: BG_COLORS }] },
];

/** A TGI Avatar with one part swapped (the tile preview of that part). */
export const withPart = (m: TgiAvatar, field: Extract<TgiAvatarBlock, { kind: "parts" }>["field"], value: string | null): TgiAvatar =>
  field === "eyes" || field === "eyebrows" || field === "mouth" ? { ...m, [field]: value ?? m[field] } : { ...m, [field]: value };

/** Picks one face feature; picking the worn one takes it off. */
export const toggleFeature = (m: TgiAvatar, feature: TgiAvatarFeature): TgiAvatar => ({ ...m, feature: m.feature === feature ? null : feature });
