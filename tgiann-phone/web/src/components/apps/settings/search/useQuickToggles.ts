import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setFlightMode, setTDropEnabled, setDoNotDisturb } from "@/store/settingsSlice";
import { flashSilent } from "@/lib/pulseSilent";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import type { QuickToggle } from "@/components/apps/settings/search/settingsIndex";

/** The Settings home toggles (Flight, Do Not Disturb, TDrop), shared by the home rows and search results. */
export function useQuickToggles(): Record<QuickToggle, { on: boolean; onChange: (on: boolean) => void }> {
  const dispatch = useAppDispatch();
  const sync = useSyncSettings();
  const flight = useAppSelector((s) => s.settings.flightMode);
  const dnd = useAppSelector((s) => s.settings.doNotDisturb);
  const tDrop = useAppSelector((s) => s.settings.tDropEnabled);
  return {
    flight: {
      on: flight,
      onChange: (on) => {
        dispatch(setFlightMode(on));
        sync();
      },
    },
    dnd: {
      on: dnd,
      onChange: (on) => {
        dispatch(setDoNotDisturb(on));
        flashSilent(on);
        sync();
      },
    },
    tDrop: {
      on: tDrop,
      onChange: (on) => {
        dispatch(setTDropEnabled(on));
        sync();
      },
    },
  };
}
