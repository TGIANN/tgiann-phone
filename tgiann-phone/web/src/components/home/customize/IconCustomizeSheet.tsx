import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Droplets, Image, Moon, Sun } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setIconCustomize } from "@/store/phoneSlice";
import { setIconAppearance, setLockHome, type IconVariant } from "@/store/settingsSlice";
import { activeLockOf } from "@/lib/lockScreen";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import Segmented from "@/components/common/Segmented";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { useGalleryTheme } from "@/components/home/widgetGallery/galleryTheme";
import IconStyleRow, { type IconStyleChoice } from "@/components/home/customize/IconStyleRow";
import LabelsRow from "@/components/home/customize/LabelsRow";
import TintPicker from "@/components/home/customize/TintPicker";

const HEADER_H = 58;
const PAD_TOP = 4;
const GAP = 16;
const STYLE_H = 100;
const LABELS_H = 52;
const WALLPAPER_H = 34;
const VARIANT_H = 34;
const TINT_H = 76;
/** Home indicator clearance under the last row. */
const PAD_BOTTOM = 34;
/** Tallest content (Tinted); the card slides down by what the current style leaves unused. */
const SHEET_H = HEADER_H + PAD_TOP + STYLE_H + GAP + LABELS_H + GAP + WALLPAPER_H + GAP + VARIANT_H + GAP + TINT_H + PAD_BOTTOM;

function unusedHeight(choice: IconStyleChoice): number {
  if (choice === "tinted") return 0;
  if (choice === "clear") return GAP + TINT_H;
  return GAP + VARIANT_H + GAP + TINT_H;
}

const rowH = (h: number) => ({ height: `calc(var(--u) * ${h})` });

/** Edit mode > Edit > Customize: icon appearance (Default, Dark, Clear, Tinted), app names and a sharp or blurred home
 *  wallpaper, applied live to the home screen and synced on close. */
export default function IconCustomizeSheet() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const t = useLang();
  const theme = useGalleryTheme();
  const sync = useSyncSettings();
  const open = useAppSelector((s) => s.phone.iconCustomizeOpen);
  const choice = useAppSelector((s) => s.settings.iconStyle);
  const variant = useAppSelector((s) => s.settings.iconVariant);
  const tint = useAppSelector((s) => s.settings.iconTint);
  const showLabels = useAppSelector((s) => s.settings.showAppLabels);
  const home = useAppSelector((s) => activeLockOf(s.settings.lockScreens, s.settings.lockScreenId).home);
  const wallpaperBlur = home.blur;
  const wasOpen = useRef(open);
  const close = () => dispatch(setIconCustomize(false));

  useEffect(() => {
    if (wasOpen.current && !open) sync();
    wasOpen.current = open;
  }, [open, sync]);

  useHomeEscape(() => {
    if (!open) return false;
    close();
    return true;
  });

  const hasVariant = choice === "clear" || choice === "tinted";
  const labels: Record<IconStyleChoice, string> = {
    default: t("UI_HOME_CUSTOMIZE_DEFAULT"),
    dark: t("UI_HOME_CUSTOMIZE_DARK"),
    clear: t("UI_HOME_CUSTOMIZE_CLEAR"),
    tinted: t("UI_HOME_CUSTOMIZE_TINTED"),
  };

  return (
    <Sheet open={open} onClose={close} height={SHEET_H} background="transparent" scrim={0} zClass="z-40" className="pointer-events-none">
      <motion.div
        className="pointer-events-auto absolute inset-0 rounded-t-[calc(var(--u)*24)]"
        style={{ background: theme.sheet }}
        initial={false}
        animate={{ y: `calc(var(--u) * ${unusedHeight(choice)})` }}
        transition={anim.homeCustomize.fit}
      >
        <div className="flex items-center justify-between px-[calc(var(--u)*20)]" style={rowH(HEADER_H)}>
          <span className="text-[calc(var(--u)*20)] leading-[calc(var(--u)*24)] font-bold" style={{ color: theme.text }}>
            {t("UI_HOME_CUSTOMIZE")}
          </span>
          <button
            type="button"
            onClick={close}
            className="flex h-[calc(var(--u)*32)] cursor-pointer items-center rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*15)] font-semibold outline-none transition-opacity duration-150 hover:opacity-80 active:opacity-60"
            style={{ background: theme.segmented.track, color: theme.accent }}
          >
            {t("UI_DONE")}
          </button>
        </div>
        <div className="flex flex-col px-[calc(var(--u)*16)]" style={{ paddingTop: `calc(var(--u) * ${PAD_TOP})`, gap: `calc(var(--u) * ${GAP})` }}>
          <div style={rowH(STYLE_H)}>
            <IconStyleRow value={choice} variant={variant} tint={tint} labels={labels} theme={theme} onChange={(next) => dispatch(setIconAppearance({ iconStyle: next }))} />
          </div>
          <LabelsRow on={showLabels} label={t("UI_HOME_CUSTOMIZE_SHOW_NAMES")} theme={theme} height={LABELS_H} onChange={(next) => dispatch(setIconAppearance({ showAppLabels: next }))} />
          <div style={rowH(WALLPAPER_H)}>
            <Segmented<"sharp" | "blur">
              value={wallpaperBlur ? "blur" : "sharp"}
              options={[
                { value: "sharp", label: t("UI_HOME_CUSTOMIZE_WALL_SHARP"), icon: Image },
                { value: "blur", label: t("UI_HOME_CUSTOMIZE_WALL_BLUR"), icon: Droplets },
              ]}
              onChange={(next) => dispatch(setLockHome({ ...home, blur: next === "blur" }))}
              theme={theme.segmented}
              size="xs"
              transition={anim.homeCustomize.thumb}
            />
          </div>
          <motion.div style={rowH(VARIANT_H)} initial={false} animate={{ opacity: hasVariant ? 1 : 0 }} transition={anim.homeCustomize.reveal} inert={!hasVariant}>
            <Segmented<IconVariant>
              value={variant}
              options={[
                { value: "light", label: t("UI_HOME_CUSTOMIZE_LIGHT_ICONS"), icon: Sun },
                { value: "dark", label: t("UI_HOME_CUSTOMIZE_DARK_ICONS"), icon: Moon },
              ]}
              onChange={(next) => dispatch(setIconAppearance({ iconVariant: next }))}
              theme={theme.segmented}
              size="xs"
              transition={anim.homeCustomize.thumb}
            />
          </motion.div>
          <motion.div style={rowH(TINT_H)} initial={false} animate={{ opacity: choice === "tinted" ? 1 : 0 }} transition={anim.homeCustomize.reveal} inert={choice !== "tinted"}>
            <TintPicker tint={tint} label={t("UI_HOME_CUSTOMIZE_COLOR")} theme={theme} onChange={(next) => dispatch(setIconAppearance({ iconTint: next }))} />
          </motion.div>
        </div>
      </motion.div>
    </Sheet>
  );
}
