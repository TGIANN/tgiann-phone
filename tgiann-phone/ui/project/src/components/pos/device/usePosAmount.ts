import store from "@/app/store";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { senderKey } from "@/store/billingSlice";
import { setPosDraft } from "@/store/posSlice";

/** Keypad editing of the draft amount, clamped to the billing max. */
export function usePosAmount() {
  const dispatch = useAppDispatch();
  const maxAmount = useAppSelector((s) => s.billing.limits.maxAmount);
  const set = (raw: string) => {
    const digits = raw.replace(/\D/g, "").replace(/^0+/, "").slice(0, String(maxAmount).length);
    dispatch(setPosDraft({ amount: digits && Number(digits) > maxAmount ? String(maxAmount) : digits }));
  };
  const current = () => store.getState().pos.draft.amount;
  return {
    append: (digits: string) => set(current() + digits),
    backspace: () => set(current().slice(0, -1)),
    clear: () => set(""),
  };
}

export function canCharge(state: ReturnType<typeof store.getState>) {
  const { draft, senders } = state.pos;
  const amount = Number(draft.amount);
  return senders.some((s) => senderKey(s) === draft.sender) && Number.isInteger(amount) && amount >= 1 && amount <= state.billing.limits.maxAmount;
}

export const useCanCharge = () => useAppSelector(canCharge);
