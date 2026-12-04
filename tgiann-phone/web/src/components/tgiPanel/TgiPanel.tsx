import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  faCalculator,
  faCamera,
  faCircleHalfStroke,
  faClock,
  faImages,
  faLocationArrow,
  faLightbulb,
  faMobileScreen,
  faTabletScreenButton,
  faMoon,
  faNoteSticky,
  faPlane,
  faSatelliteDish,
  faSun,
  faVolumeHigh, faUserSecret } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { setFlightMode, setTDropEnabled, setBrightness, setDoNotDisturb, setStreamerMode, setTheme, setVolume } from "@/store/settingsSlice";
import { openApp } from "@/store/phoneSlice";
import { foldPhone } from "@/store/foldActions";
import { setTgiPanelOpen } from "@/store/screenShareSlice";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { flashSilent } from "@/lib/pulseSilent";
import { startShare, stopShare } from "@/lib/screenShare";
import { toggleFlashlight } from "@/lib/flashlight";
import { useCcShares } from "@/components/tgiPanel/useCcShares";
import { CcProfile } from "@/components/tgiPanel/CcProfile";
import { pushSettingsPage, resetSettingsApp } from "@/store/settingsAppSlice";
import { TgiGlass } from "@/components/glass/TgiGlass";
import { CcGroup, CcShortcut, CcSlider, CcToggle, CcWide } from "@/components/tgiPanel/CcParts";

/** Only transforms here: the tiles fade on their own (TILE_FADE), an opacity on this grid would cut their glass off. */
const GRID_MOTION = { hidden: { scale: 0.92, y: -16 }, shown: { scale: 1, y: 0 } };

/** Swipe up this far on the panel to close it. */
const CLOSE_PULL_PX = 40;

const SHORTCUTS = [
  { app: "camera", icon: faCamera, label: "UI_CC_CAMERA" },
  { app: "calculator", icon: faCalculator, label: "UI_CC_CALCULATOR" },
  { app: "clock", icon: faClock, label: "UI_CC_CLOCK" },
  { app: "notes", icon: faNoteSticky, label: "UI_CC_NOTES" },
  { app: "gallery", icon: faImages, label: "UI_CC_GALLERY" },
];

/** TGI Panel over the phone: connectivity, Show phone nearby, brightness, volume and shortcuts. */
export default function TgiPanel() {
  const dispatch = useAppDispatch();
  const t = useLang();
  const sync = useSyncSettings();
  const open = useAppSelector((s) => s.screenShare.tgiPanelOpen);
  const settings = useAppSelector((s) => s.settings);
  const sharing = useAppSelector((s) => s.screenShare.sharing);
  const viewers = useAppSelector((s) => s.screenShare.viewers.length);
  const shareActive = useAppSelector((s) => s.phone.showPhoneNearby.active);
  const unlocked = useAppSelector((s) => s.phone.lockState === "unlocked");
  const flashlight = useAppSelector((s) => s.phone.flashlight);
  const unfolded = useAppSelector((s) => s.phone.unfolded);

  const [busy, setBusy] = useState(false);
  const pullFrom = useRef<number | null>(null);
  const close = () => dispatch(setTgiPanelOpen(false));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dispatch(setTgiPanelOpen(false));
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dispatch]);

  const toggleShare = async () => {
    if (busy) return;
    setBusy(true);
    if (sharing) stopShare();
    else await startShare();
    setBusy(false);
  };

  const { phoneNumber, myName, canShareLocation, shareNumber, shareLocation } = useCcShares(close);
  const openProfile = () => {
    dispatch(resetSettingsApp());
    dispatch(openApp("settings"));
    dispatch(pushSettingsPage("profile"));
    close();
  };

  const apply = (action: Parameters<typeof dispatch>[0]) => {
    dispatch(action);
    sync();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="cc"
          className="absolute inset-0 z-40"
          initial={{ backgroundColor: "rgba(0,0,0,0)" }}
          animate={{ backgroundColor: "rgba(0,0,0,0.38)" }}
          exit={{ backgroundColor: "rgba(0,0,0,0)" }}
          transition={{ duration: 0.25 }}
          onClick={(e) => e.target === e.currentTarget && close()}
          onPointerDown={(e) => {
            // Only a drag that starts on empty space closes it; sliders and buttons keep their own drags
            pullFrom.current = (e.target as Element).closest("button, [role=slider]") ? null : e.clientY;
          }}
          onPointerMove={(e) => {
            if (pullFrom.current !== null && pullFrom.current - e.clientY > CLOSE_PULL_PX) {
              pullFrom.current = null;
              close();
            }
          }}
          onPointerUp={() => (pullFrom.current = null)}
        >
          <TgiGlass blur={24} className="pointer-events-none absolute inset-0 rounded-[var(--screen-r)] [--bb-r:var(--screen-r)]" />
          <motion.div
            className="relative grid grid-cols-4 gap-[calc(var(--u)*12)] px-[calc(var(--u)*22)]"
            style={{ paddingTop: "calc(var(--u) * 96)", transformOrigin: "top right", width: "calc(var(--u) * 394)", marginLeft: "auto" }}
            variants={GRID_MOTION}
            initial="hidden"
            animate="shown"
            exit="hidden"
            transition={{ type: "spring", bounce: 0, duration: 0.35 }}
            onClick={(e) => e.target === e.currentTarget && close()}
          >
            <CcGroup className="col-span-2 row-span-2">
              <CcToggle icon={faPlane} label={t("UI_SET_FLIGHT")} on={settings.flightMode} color="#ff9500" onChange={(on) => apply(setFlightMode(on))} />
              <CcToggle icon={faSatelliteDish} label={t("UI_SET_TDROP")} on={settings.tDropEnabled} color="#32ade6" onChange={(on) => apply(setTDropEnabled(on))} />
              <CcToggle
                icon={faMoon}
                label={t("UI_SET_DND")}
                on={settings.doNotDisturb}
                color="#5e5ce6"
                onChange={(on) => {
                  apply(setDoNotDisturb(on));
                  flashSilent(on);
                }}
              />
              <CcToggle
                icon={faCircleHalfStroke}
                label={t("UI_SET_DARK_MODE")}
                on={settings.theme === "dark"}
                color="#3a3a3c"
                onChange={(on) => apply(setTheme(on ? "dark" : "light"))}
              />
            </CcGroup>
            <CcSlider
              icon={faSun}
              label={t("UI_CC_BRIGHTNESS")}
              value={(settings.brightness - 0.25) / 0.75}
              onChange={(v) => dispatch(setBrightness(0.25 + v * 0.75))}
              onCommit={sync}
            />
            <CcSlider
              icon={faVolumeHigh}
              label={t("UI_CC_VOLUME")}
              value={settings.volumes.media}
              onChange={(v) => dispatch(setVolume({ key: "media", value: v }))}
              onCommit={sync}
            />
            {unlocked && phoneNumber && <CcProfile name={myName} phoneNumber={phoneNumber} onOpen={openProfile} onShare={shareNumber} />}
            {shareActive && (
              <CcWide
                icon={faMobileScreen}
                title={t("UI_SHOW_PHONE_NEARBY")}
                text={sharing ? (viewers > 0 ? t("UI_SHOW_PHONE_VIEWERS", viewers) : t("UI_SHOW_PHONE_WAITING")) : t("UI_SHOW_PHONE_OFF")}
                on={sharing}
                color="#34c759"
                disabled={busy}
                onClick={() => void toggleShare()}
              />
            )}
            {unlocked && (
              <CcShortcut
                icon={unfolded ? faMobileScreen : faTabletScreenButton}
                label={t(unfolded ? "UI_CC_FOLD" : "UI_CC_UNFOLD")}
                on={unfolded}
                onClick={() => {
                  dispatch(foldPhone());
                  close();
                }}
              />
            )}
            <CcShortcut icon={faLightbulb} label={t("UI_ACTION_FLASHLIGHT")} on={flashlight} onClick={() => void toggleFlashlight()} />
            <CcShortcut icon={faUserSecret} label={t("UI_STREAMER_MODE")} on={settings.streamerMode.on} onClick={() => apply(setStreamerMode({ on: !settings.streamerMode.on }))} />
            {unlocked && canShareLocation && <CcShortcut icon={faLocationArrow} label={t("UI_CC_SHARE_LOCATION")} onClick={() => void shareLocation()} />}
            {unlocked &&
              SHORTCUTS.map((item) => (
                <CcShortcut
                  key={item.app}
                  icon={item.icon}
                  label={t(item.label)}
                  onClick={() => {
                    dispatch(openApp(item.app));
                    close();
                  }}
                />
              ))}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
