import type { ClockStatePayload } from "@/components/apps/clock/clockTypes";

/** Browser-mode clock: a few alarms, cities and saved timers. */
export const MOCK_CLOCK_STATE: ClockStatePayload = {
  config: {
    snoozeMinutes: 9,
    ringSeconds: 300,
    maxAlarms: 10,
    maxCities: 10,
    maxPresets: 12,
    sounds: [
      { id: "clock_radar", label: "Radar" },
      { id: "clock_beacon", label: "Beacon" },
      { id: "clock_chimes", label: "Chimes" },
      { id: "clock_digital", label: "Digital" },
      { id: "clock_pulse", label: "Pulse" },
    ],
  },
  alarms: [
    { id: "a1", hour: 7, minute: 33, days: 62, label: "Work", sound: "clock_radar", snooze: true, enabled: true },
    { id: "a2", hour: 8, minute: 0, days: 0, label: "", sound: "clock_beacon", snooze: true, enabled: true },
    { id: "a3", hour: 22, minute: 20, days: 127, label: "Meds", sound: "clock_chimes", snooze: false, enabled: false },
  ],
  cities: ["london", "sydney", "new_york"],
  presets: [
    { id: "p1", label: "Brush teeth", seconds: 120 },
    { id: "p2", label: "Face mask", seconds: 900 },
    { id: "p3", label: "Boil eggs", seconds: 600 },
    { id: "p4", label: "Nap", seconds: 1800 },
  ],
  timer: false,
  stopwatch: false,
  prefs: { timerSound: "clock_radar" },
};
