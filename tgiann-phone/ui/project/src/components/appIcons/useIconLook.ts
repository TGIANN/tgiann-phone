import { useAppSelector } from "@/app/hooks";
import { resolveIconLook, type IconLook } from "@/components/appIcons/iconPaint";

/** Current icon appearance as primitives: the look, and the tint only while a tinted look is on. */
export function useIconLook(): { look: IconLook; tint: string } {
  const look = useAppSelector((s) => resolveIconLook(s.settings.iconStyle, s.settings.iconVariant));
  const tint = useAppSelector((s) => (s.settings.iconStyle === "tinted" ? s.settings.iconTint : ""));
  return { look, tint };
}
