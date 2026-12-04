import { createElement } from "react";
import { Sun } from "lucide-react";
import { weatherGlyph } from "@/components/home/widgets/weatherModel";

const SUN_COLOR = "#ffd60a";

/** Condition glyph for a weather type at a game hour; the sun keeps its yellow. */
export default function WeatherGlyph({ weather, hour, className }: { weather: string; hour: number; className: string }) {
  const icon = weatherGlyph(weather, hour);
  return createElement(icon, { className, strokeWidth: 2.2, style: icon === Sun ? { color: SUN_COLOR } : undefined });
}
