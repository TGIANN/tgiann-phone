import { Droplets, Keyboard, Move, Smartphone, Sparkles, Sun, Zap } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setMovingPhone } from "@/store/phoneSlice";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { setBlurEffects, setBrightness, setPhoneScale, setShowKeyHints, setTheme } from "@/store/settingsSlice";
import type { GlassQuality, PhoneTheme } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { Card, RadioMark, Row } from "@/components/apps/settings/parts";
import { Slider } from "@/components/apps/settings/SettingsSlider";
import { cn } from "@/lib/utils";

function ThemePreview({ mode }: { mode: PhoneTheme }) {
  const dark = mode === "dark";
  return (
    <div
      className={cn(
        "flex h-[calc(var(--u)*150)] w-[calc(var(--u)*100)] flex-col gap-[calc(var(--u)*4)] rounded-[calc(var(--u)*14)] border-2 p-[calc(var(--u)*8)]",
        dark ? "border-[#2c3036] bg-[#0f1115]" : "border-[#eaeaea] bg-white"
      )}
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={cn("flex items-center gap-[calc(var(--u)*4)] rounded-[calc(var(--u)*6)] p-[calc(var(--u)*6)]", dark ? "bg-[#16181d]" : "bg-[#f5f6f8]")}
        >
          <span className={cn("size-[calc(var(--u)*12)] shrink-0 rounded-full", dark ? "bg-[#8e8e93]" : "bg-white")} />
          <span className="flex flex-1 flex-col gap-[calc(var(--u)*3)]">
            <span className={cn("h-[calc(var(--u)*2)] rounded-full", dark ? "bg-[#8e8e93]" : "bg-white")} />
            <span className={cn("h-[calc(var(--u)*2)] rounded-full", dark ? "bg-[#8e8e93]" : "bg-white")} />
          </span>
        </div>
      ))}
    </div>
  );
}

const GLASS_LABELS: Record<GlassQuality, string> = {
  auto: "UI_SET_GLASS_AUTO",
  high: "UI_SET_GLASS_HIGH",
  low: "UI_SET_GLASS_LOW",
  off: "UI_SET_GLASS_OFF",
};

export default function DisplayPage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const sync = useSyncSettings();
  const theme = useAppSelector((s) => s.settings.theme);
  const brightness = useAppSelector((s) => s.settings.brightness);
  const phoneScale = useAppSelector((s) => s.settings.phoneScale);
  const blurEffects = useAppSelector((s) => s.settings.blurEffects);
  const glassQuality = useAppSelector((s) => s.settings.glassQuality);
  const motionLevel = useAppSelector((s) => s.settings.motionLevel);
  const showKeyHints = useAppSelector((s) => s.settings.showKeyHints);

  const pick = (mode: PhoneTheme) => {
    dispatch(setTheme(mode));
    sync();
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <Card>
        <div className="flex items-start justify-center gap-[calc(var(--u)*40)] py-[calc(var(--u)*20)]">
          {(["light", "dark"] as PhoneTheme[]).map((mode) => (
            <button key={mode} onClick={() => pick(mode)} className="flex cursor-pointer flex-col items-center gap-[calc(var(--u)*8)] outline-none">
              <ThemePreview mode={mode} />
              <span className="text-[calc(var(--u)*12)] font-medium" style={{ color: theme === mode ? t.text : t.muted }}>
                {lang(mode === "light" ? "UI_SET_LIGHT_MODE" : "UI_SET_DARK_MODE")}
              </span>
              <RadioMark selected={theme === mode} />
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <div className="flex items-center gap-[calc(var(--u)*12)] py-[calc(var(--u)*20)]">
          <span className="flex size-[calc(var(--u)*32)] shrink-0 items-center justify-center rounded-full bg-[#0089ff]">
            <Sun className="w-[calc(var(--u)*16)] text-white" strokeWidth={2.2} />
          </span>
          <Slider
            value={(brightness - 0.25) / 0.75}
            onChange={(v) => dispatch(setBrightness(0.25 + v * 0.75))}
            onCommit={sync}
          />
        </div>
      </Card>
      <Card>
        <div className="flex items-center gap-[calc(var(--u)*12)] py-[calc(var(--u)*20)]">
          <span className="flex size-[calc(var(--u)*32)] shrink-0 items-center justify-center rounded-full bg-[#5856d6]">
            <Smartphone className="w-[calc(var(--u)*16)] text-white" strokeWidth={2.2} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*6)]">
            <div className="flex items-center justify-between">
              <span className="text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
                {lang("UI_SET_PHONE_SIZE")}
              </span>
              <span className="text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
                {phoneScale}%
              </span>
            </div>
            <Slider
              value={(phoneScale - 50) / 45}
              onChange={(v) => dispatch(setPhoneScale(50 + v * 45))}
              onCommit={sync}
            />
          </div>
        </div>
      </Card>
      <Card>
        <Row
          icon={Droplets}
          iconBg="#0089ff"
          label={lang("UI_SET_BLUR_TITLE")}
          description={lang("UI_SET_BLUR_DESC")}
          toggle={{
            on: blurEffects,
            onChange: (v) => {
              dispatch(setBlurEffects(v));
              sync();
            },
          }}
          divider={blurEffects}
        />
        {blurEffects && (
          <Row
            icon={Sparkles}
            iconBg="#af52de"
            label={lang("UI_SET_GLASS_TITLE")}
            value={lang(GLASS_LABELS[glassQuality])}
            onPress={() => dispatch(pushSettingsPage("glass"))}
            divider={false}
          />
        )}
      </Card>
      <Card>
        <Row
          icon={Zap}
          iconBg="#ff9500"
          label={lang("UI_SETUP_MOTION")}
          value={lang(
            motionLevel === "full" ? "UI_SETUP_MOTION_FULL" : motionLevel === "reduced" ? "UI_SETUP_MOTION_REDUCED" : "UI_SETUP_MOTION_OFF"
          )}
          onPress={() => dispatch(pushSettingsPage("animations"))}
          divider={false}
        />
      </Card>
      <Card>
        <Row
          icon={Move}
          iconBg="#34c759"
          label={lang("UI_SET_MOVE_TITLE")}
          description={lang("UI_SET_PHONE_POS_DESC")}
          onPress={() => dispatch(setMovingPhone(true))}
        />
        <Row
          icon={Keyboard}
          iconBg="#8e8e93"
          label={lang("UI_SET_KEY_HINTS_TITLE")}
          description={lang("UI_SET_KEY_HINTS_DESC")}
          toggle={{
            on: showKeyHints,
            onChange: (v) => {
              dispatch(setShowKeyHints(v));
              sync();
            },
          }}
          divider={false}
        />
      </Card>
    </div>
  );
}
