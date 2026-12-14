import type { RootState } from "@/app/store";

/** A ring tucked into the pulse (phone in use, peeking, or the player put the ring screen away). */
export const selectIncomingBanner = (s: RootState) =>
  s.activeCall.call?.status === "ringing" && s.activeCall.call.direction === "incoming" && s.activeCall.minimized && s.phone.open;
