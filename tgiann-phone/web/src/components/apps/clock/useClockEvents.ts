import { useEffect } from "react";
import { useNuiEvent } from "fivem-nui-react";
import { applyClockState } from "@/components/apps/clock/clockStore";
import { ringKey, stopRing } from "@/components/apps/clock/clockRing";
import { startClockScheduler } from "@/components/apps/clock/clockScheduler";
import type { ClockStatePayload } from "@/components/apps/clock/clockTypes";

/** Lua pushes the account's clock (and false on sign-out); the answer / decline keys reach a ringing alarm through `clockKey`. */
export function useClockEvents() {
  useEffect(() => startClockScheduler(), []);

  useNuiEvent<ClockStatePayload | false>("clockState", (data) => {
    if (!data) stopRing();
    applyClockState(data ?? false);
  });

  useNuiEvent<{ action?: string }>("clockKey", (data) => {
    if (data?.action === "accept" || data?.action === "decline") ringKey(data.action);
  });
}
