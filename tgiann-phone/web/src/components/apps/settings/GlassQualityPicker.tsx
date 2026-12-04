import { faBan, faGem, faWandMagicSparkles, faWater } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { useAppSelector } from "@/app/hooks";
import type { GlassQuality } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, RadioMark } from "@/components/apps/settings/parts";
import { FaIcon } from "@/components/ui/FaIcon";
import { TgiGlass } from "@/components/glass/TgiGlass";

const LEVELS: { id: GlassQuality; icon: IconDefinition; color: string; labelKey: string; subKey: string }[] = [
  { id: "auto", icon: faWandMagicSparkles, color: "#0089ff", labelKey: "UI_SET_GLASS_AUTO", subKey: "UI_SET_GLASS_AUTO_SUB" },
  { id: "high", icon: faGem, color: "#af52de", labelKey: "UI_SET_GLASS_HIGH", subKey: "UI_SET_GLASS_HIGH_SUB" },
  { id: "low", icon: faWater, color: "#34c759", labelKey: "UI_SET_GLASS_LOW", subKey: "UI_SET_GLASS_LOW_SUB" },
  { id: "off", icon: faBan, color: "#8e8e93", labelKey: "UI_SET_GLASS_OFF", subKey: "UI_SET_GLASS_OFF_SUB" },
];

const STRIPES = "repeating-linear-gradient(115deg, #ff9f0a 0 calc(var(--u)*14), #0a84ff calc(var(--u)*14) calc(var(--u)*28), #30d158 calc(var(--u)*28) calc(var(--u)*42), #ff375f calc(var(--u)*42) calc(var(--u)*56))";

/** Striped card with a glass pill on it: shows what the picked level does to the edges. */
function GlassDemo() {
  const lang = useLang();
  return (
    <div className="relative flex h-[calc(var(--u)*140)] items-center justify-center overflow-hidden rounded-[calc(var(--u)*14)]" style={{ background: STRIPES }}>
      <TgiGlass
        blur={4}
        rim
        className="flex h-[calc(var(--u)*64)] w-[calc(var(--u)*220)] items-center justify-center rounded-full text-[calc(var(--u)*15)] font-semibold text-white"
        style={{ background: "rgba(255,255,255,0.12)" }}
      >
        {lang("UI_SET_GLASS_TITLE")}
      </TgiGlass>
    </div>
  );
}

/** TGI Glass quality: live preview + radio list (Settings > Display > TGI Glass). */
export default function GlassQualityPicker({ onChange }: { onChange: (quality: GlassQuality) => void }) {
  const t = useSettingsTheme();
  const lang = useLang();
  const quality = useAppSelector((s) => s.settings.glassQuality);
  const blurFx = useAppSelector((s) => s.settings.blurEffects);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)]">
      <GlassDemo />
      <p className="px-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
        {lang(blurFx ? "UI_SET_GLASS_DESC" : "UI_SET_GLASS_BLUR_OFF")}
      </p>
      <Card>
        {LEVELS.map(({ id, icon, color, labelKey, subKey }, i) => (
          <div key={id} className="relative">
            <button
              onClick={() => onChange(id)}
              className="flex min-h-[calc(var(--u)*60)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] py-[calc(var(--u)*10)] outline-none transition duration-150 active:opacity-60"
            >
              <span className="flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full" style={{ background: color }}>
                <FaIcon icon={icon} className="size-[calc(var(--u)*16)]" style={{ color: "#ffffff" }} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col items-start gap-[calc(var(--u)*2)] text-left">
                <span className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.text }}>
                  {lang(labelKey)}
                </span>
                <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
                  {lang(subKey)}
                </span>
              </span>
              <RadioMark selected={quality === id} />
            </button>
            {i < LEVELS.length - 1 && <div className="absolute inset-x-0 bottom-0 h-px" style={{ background: t.divider }} />}
          </div>
        ))}
      </Card>
    </div>
  );
}
