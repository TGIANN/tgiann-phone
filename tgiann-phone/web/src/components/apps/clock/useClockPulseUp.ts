import { useAppSelector } from "@/app/hooks";
import { selectIncomingBanner } from "@/components/call/callSelectors";
import { useClockStore } from "@/components/apps/clock/clockStore";

/** A ringing clock in the pulse shows while the phone is out or peeking; an incoming call takes the pulse first. */
export function useClockPulseUp() {
  const ringing = useClockStore((s) => s.ring !== null);
  const open = useAppSelector((s) => s.phone.open);
  const callUp = useAppSelector(selectIncomingBanner);
  return ringing && open && !callUp;
}
