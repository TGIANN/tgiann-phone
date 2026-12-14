import { createSelector } from "@reduxjs/toolkit";
import { shallowEqual } from "react-redux";
import type { RootState } from "@/app/store";

const EMPTY: Record<string, number> = {};

export const selectBadgeCounts = createSelector(
  [(s: RootState) => s.notif.items, (s: RootState) => s.settings.appNotifPrefs, (s: RootState) => s.settings.appNotifOptions],
  (items, prefs, options) => {
    if (items.length === 0) return EMPTY;
    const counts: Record<string, number> = {};
    for (const n of items) {
      if (prefs[n.app] !== false && options[n.app]?.badge !== false) counts[n.app] = (counts[n.app] ?? 0) + 1;
    }
    return counts;
  },
  { memoizeOptions: { resultEqualityCheck: shallowEqual } }
);

export function sumBadges(counts: Record<string, number>, apps: readonly string[]): number {
  let total = 0;
  for (const id of apps) total += counts[id] ?? 0;
  return total;
}
