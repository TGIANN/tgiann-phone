import { createElement } from "react";
import type { LucideProps } from "lucide-react";
import { placeGlyph } from "@/lib/maps/placeIcons";

/** Lucide glyph of a place: its named icon, else its category's. */
export default function PlaceGlyph({ icon, category, ...props }: LucideProps & { icon?: string; category?: string }) {
  return createElement(placeGlyph(icon, category), props);
}
