import Tooltip from "@/components/Tooltip";
import { hexToHue, hslToHex } from "@/components/appIcons/iconColor";
import HueSlider, { HUE_LIGHT, HUE_SAT } from "@/components/home/customize/HueSlider";
import type { GalleryTheme } from "@/components/home/widgetGallery/galleryTheme";

interface TintPickerProps {
  tint: string;
  label: string;
  theme: GalleryTheme;
  onChange: (tint: string) => void;
}

const PRESETS = ["#7B61FF", "#0A84FF", "#32ADE6", "#30D158", "#FFD60A", "#FF9F0A", "#FF453A", "#FF2D78"];

/** Tinted style color: hue slider plus preset swatches. */
export default function TintPicker({ tint, label, theme, onChange }: TintPickerProps) {
  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)]">
      <HueSlider hue={Math.round(hexToHue(tint))} color={tint} label={label} onChange={(h) => onChange(hslToHex(h, HUE_SAT, HUE_LIGHT))} />
      <div className="flex items-center justify-between px-[calc(var(--u)*2)]">
        {PRESETS.map((hex) => {
          const active = hex === tint.toUpperCase();
          return (
            <Tooltip key={hex} label={hex}>
              <button
                type="button"
                aria-label={hex}
                aria-pressed={active}
                onClick={() => onChange(hex)}
                className="size-[calc(var(--u)*30)] cursor-pointer rounded-full outline-none transition-transform duration-150 hover:scale-108 active:scale-92"
                style={{ background: hex, boxShadow: active ? `0 0 0 calc(var(--u)*2) ${theme.sheet}, 0 0 0 calc(var(--u)*4) ${theme.text}` : "inset 0 0 0 calc(var(--u)*0.5) rgba(0,0,0,0.12)" }}
              />
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
