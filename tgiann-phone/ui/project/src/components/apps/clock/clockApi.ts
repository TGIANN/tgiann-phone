import { fetchNui } from "@/lib/nui";
import { MOCK_CLOCK_STATE } from "@/dev/mockClock";
import { getClock } from "@/components/apps/clock/clockStore";
import type { ClockSection, ClockStatePayload } from "@/components/apps/clock/clockTypes";

const SECTION_VALUE: Record<ClockSection, () => unknown> = {
  alarms: () => getClock().alarms,
  cities: () => getClock().cities,
  presets: () => getClock().presets,
  timer: () => getClock().timer,
  stopwatch: () => getClock().stopwatch,
  prefs: () => getClock().prefs,
};

export const clockApi = {
  get: () =>
    fetchNui<ClockStatePayload | false>("clockGet", {}, { mockData: __PHONE_MOCK__ ? MOCK_CLOCK_STATE : undefined, mockDelay: 200 }).catch(() => false as const),
  /** Stores one section as it is in the store now. */
  save: (section: ClockSection) => {
    if (!getClock().loaded) return;
    fetchNui<boolean>("clockSave", { section, value: SECTION_VALUE[section]() ?? null }, { mockData: true, mockDelay: 60 }).catch(() => {});
  },
  ringing: (active: boolean) => {
    fetchNui("clockRinging", { active }, { mockData: true, mockDelay: 0 }).catch(() => {});
  },
};
