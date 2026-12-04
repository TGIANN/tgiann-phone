import Tooltip from "@/components/Tooltip";
import { hexToHue, hslToHex } from "@/components/appIcons/iconColor";
import HueSlider, { HUE_LIGHT, HUE_SAT } from "@/components/home/customize/HueSlider";
import type { GalleryTheme } from "@/components/home/widgetGallery/galleryTheme";

export interface PickedColor {
  color: string;
  color2: string | null;
}

function Swatch({ label, background, active, theme, onPress }: { label: string; background: string; active: boolean; theme: GalleryTheme; onPress: () => void }) {
  return (
    <Tooltip label={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        onClick={onPress}
        className="size-[calc(var(--u)*30)] cursor-pointer rounded-full outline-none transition-transform duration-150 hover:scale-108 active:scale-92"
        style={{ background, boxShadow: active ? `0 0 0 calc(var(--u)*2) ${theme.sheet}, 0 0 0 calc(var(--u)*4) ${theme.text}` : "inset 0 0 0 calc(var(--u)*0.5) rgba(0,0,0,0.18)" }}
      />
    </Tooltip>
  );
}

/** Color picker of the editor: solid swatches, two stop gradients (optional) and a hue slider, the same look as the
 *  home screen tint picker. */
export default function ClockColorRow({ value, colors, gradients, label, theme, onChange }: { value: PickedColor; colors: string[]; gradients?: [string, string][]; label: string; theme: GalleryTheme; onChange: (value: PickedColor) => void }) {
  const hex = value.color.toLowerCase();
  return (
    <div className="flex flex-col gap-[calc(var(--u)*12)]">
      <div className="grid grid-cols-9 justify-items-center">
        {colors.map((preset) => (
          <Swatch key={preset} label={preset.toUpperCase()} background={preset} active={!value.color2 && preset === hex} theme={theme} onPress={() => onChange({ color: preset, color2: null })} />
        ))}
      </div>
      {gradients && (
        <div className="grid grid-cols-9 justify-items-center">
          {gradients.map(([a, b]) => (
            <Swatch
              key={`${a}${b}`}
              label={`${a.toUpperCase()} / ${b.toUpperCase()}`}
              background={`linear-gradient(180deg, ${a}, ${b})`}
              active={value.color2 === b && hex === a}
              theme={theme}
              onPress={() => onChange({ color: a, color2: b })}
            />
          ))}
        </div>
      )}
      <HueSlider hue={Math.round(hexToHue(value.color))} color={value.color} label={label} onChange={(h) => onChange({ color: hslToHex(h, HUE_SAT, HUE_LIGHT).toLowerCase(), color2: null })} />
    </div>
  );
}
