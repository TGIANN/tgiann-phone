import { useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useAnim } from "@/lib/anim";
import { usePulseLayerShown } from "@/lib/pulseExtent";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setFlightMode } from "@/store/settingsSlice";
import { setTgiPanelOpen } from "@/store/screenShareSlice";
import { BatteryIcon, MoonIcon, PlaneIcon, SignalIcon, WifiIcon } from "@/components/StatusIcons";
import Tooltip from "@/components/Tooltip";
import { useLbCompatState } from "@/components/compat/lbCompatStore";
import { useBattery } from "@/lib/battery";
import { useSignal } from "@/lib/signal";
import { useClock } from "@/hooks/useClock";
import { useLang } from "@/hooks/useLang";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { PULSE_CENTER_Y, SCREEN_BLEED, STATUS_BAR_H, STATUS_RIGHT_EDGE_X, STATUS_TIME_CENTER_X, u } from "@/components/pulseGeometry";

const TIME_BOX_W = 100;
const ROW_H = 20;
const ROW_TOP = PULSE_CENTER_Y - ROW_H / 2;
/** Pull down this far on the right ear to open TGI Panel. */
const PULL_OPEN_PX = 12;
/** Width of the hover zone over the right ear. */
const CC_ZONE_W = 60;

/** status bar: time (plus focus moon) in the left ear, cellular / Wi-Fi / battery in the right ear, all centered on the pulse's midline. */
export default function StatusBar() {
  const dispatch = useAppDispatch();
  const sync = useSyncSettings();
  const { hhmm } = useClock();
  const t = useLang();
  const theme = useAppSelector((s) => s.settings.theme);
  const activeApp = useAppSelector((s) => s.phone.activeApp);
  const editMode = useAppSelector((s) => s.phone.homeEditMode && s.phone.activeApp === null && s.phone.lockState === "unlocked");
  const wallpaperTone = useAppSelector((s) => s.phone.wallpaperTone.top);
  const flightMode = useAppSelector((s) => s.settings.flightMode);
  const doNotDisturb = useAppSelector((s) => s.settings.doNotDisturb);
  const noSim = useAppSelector((s) => s.phone.simEnabled && !s.phone.phoneNumber);
  const simDisabled = useAppSelector((s) => s.phone.sim?.disabled === true);
  const setupActive = useAppSelector((s) => s.setup.active);
  const deviceLocked = useAppSelector((s) => s.phone.deviceLockedBy !== null);
  const { serviceBars } = useLbCompatState();
  const battery = useBattery();
  const signal = useSignal();
  const signalBars = serviceBars ?? (signal.active ? signal.bars : 4);
  const noService = serviceBars === null && signal.active && signal.bars <= 0;
  const batteryFill = !battery.active ? undefined : battery.charging ? "#34c759" : battery.level <= 20 ? "#ff3b30" : undefined;
  const darkContent = deviceLocked ? false : activeApp !== null || setupActive ? theme === "light" : wallpaperTone === "dark";
  const anim = useAnim();
  const earsUp = usePulseLayerShown("live");
  const pulseWide = usePulseLayerShown("wide");
  const pullFrom = useRef<number | null>(null);
  const [ccHover, setCcHover] = useState(false);

  if (editMode) return null;

  const toggleClass = earsUp || pulseWide ? "pointer-events-none inline-flex" : "pointer-events-auto inline-flex";

  const toggleFlight = () => {
    dispatch(setFlightMode(!flightMode));
    sync();
  };

  return (
    <motion.div
      data-capture-top
      className={cn("pointer-events-none absolute z-20 transition-colors duration-200", darkContent ? "text-[#111]" : "text-white")}
      style={{ left: u(SCREEN_BLEED), top: u(SCREEN_BLEED), width: "var(--screen-w)", height: u(STATUS_BAR_H) }}
      initial={false}
      animate={anim.statusItemYield(pulseWide)}
    >
      <motion.div
        className="absolute flex items-center justify-center"
        style={{ left: u(STATUS_TIME_CENTER_X - TIME_BOX_W / 2), top: u(ROW_TOP), width: u(TIME_BOX_W), height: u(ROW_H) }}
        initial={false}
        animate={anim.statusTimeYield(earsUp)}
      >
        <span className="relative text-[calc(var(--u)*17)] leading-[calc(var(--u)*20)] font-semibold tabular-nums tracking-[calc(var(--u)*-0.3)]">
          {hhmm}
          {doNotDisturb && (
            <motion.span
              className="absolute left-full ml-[calc(var(--u)*5)] flex"
              style={{ top: u((ROW_H - 13) / 2) }}
              initial={false}
              animate={anim.statusItemYield(earsUp)}
            >
              <MoonIcon style={{ width: u(13), height: u(13) }} />
            </motion.span>
          )}
        </span>
      </motion.div>

      {/* Hovering the right ear shows the TGI Panel grabber under the icons */}
      <div
        className={cn("absolute", pulseWide ? "pointer-events-none" : "pointer-events-auto")}
        style={{ left: u(STATUS_RIGHT_EDGE_X - CC_ZONE_W), top: u(ROW_TOP - 6), width: u(CC_ZONE_W + 20), height: u(STATUS_BAR_H - ROW_TOP + 12) }}
        onPointerEnter={() => setCcHover(true)}
        onPointerLeave={() => setCcHover(false)}
      >
        <button
          type="button"
          aria-label={t("UI_TGI_PANEL")}
          onClick={() => dispatch(setTgiPanelOpen(true))}
          onPointerDown={(e) => (pullFrom.current = e.clientY)}
          onPointerMove={(e) => {
            if (pullFrom.current !== null && e.clientY - pullFrom.current > PULL_OPEN_PX) {
              pullFrom.current = null;
              dispatch(setTgiPanelOpen(true));
            }
          }}
          onPointerUp={() => (pullFrom.current = null)}
          onPointerLeave={() => (pullFrom.current = null)}
          className="absolute inset-x-[calc(var(--u)*16)] flex h-[calc(var(--u)*16)] cursor-pointer items-center justify-center transition-opacity duration-150"
          style={{ top: u(ROW_H + 10), opacity: ccHover ? 1 : 0 }}
        >
          <span className="h-[calc(var(--u)*4)] w-full rounded-full bg-current" />
        </button>
      </div>
      <div
        className="absolute flex items-center gap-[calc(var(--u)*7)]"
        style={{ right: u(390 - STATUS_RIGHT_EDGE_X), top: u(ROW_TOP), height: u(ROW_H) }}
        onPointerEnter={() => setCcHover(true)}
        onPointerLeave={() => setCcHover(false)}
      >
        <motion.div
          className="flex items-center gap-[calc(var(--u)*7)]"
          initial={false}
          animate={anim.statusItemYield(earsUp)}
        >
          {flightMode ? (
            <Tooltip label={t("UI_STATUS_FLIGHT_OFF")} side="bottom" className={toggleClass}>
              <button onClick={toggleFlight} className="flex cursor-pointer items-center transition-opacity duration-150 hover:opacity-70 active:opacity-50">
                <PlaneIcon style={{ width: u(17), height: u(17) }} />
              </button>
            </Tooltip>
          ) : noSim || noService ? (
            <span className="max-w-[calc(var(--u)*56)] truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] font-semibold">{t(noSim ? (simDisabled ? "UI_SIM_DISABLED_SHORT" : "UI_SIM_NO_SIM") : "UI_STATUS_NO_SERVICE")}</span>
          ) : (
            <Tooltip label={t("UI_STATUS_FLIGHT_ON")} side="bottom" className={toggleClass}>
              <button onClick={toggleFlight} className="flex cursor-pointer items-center gap-[calc(var(--u)*7)] transition-opacity duration-150 hover:opacity-70 active:opacity-50">
                <SignalIcon level={signalBars} style={{ width: u(19), height: u(12) }} />
                <WifiIcon style={{ width: u(17), height: u(12) }} />
              </button>
            </Tooltip>
          )}
        </motion.div>
        <BatteryIcon level={battery.level / 100} fill={batteryFill} charging={battery.active && battery.charging} style={{ width: u(27), height: u(13) }} />
      </div>
    </motion.div>
  );
}
