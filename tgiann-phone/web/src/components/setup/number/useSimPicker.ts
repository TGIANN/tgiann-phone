import { useEffect, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch } from "@/app/hooks";
import { setPhoneNumber, setSimState } from "@/store/phoneSlice";
import { invalidateContacts } from "@/store/contactsSlice";
import { invalidateChat } from "@/store/chatSlice";
import type { SimActionResult, SimItem, SimListResult } from "@/types/phone";
import { MOCK_SIM_LIST } from "@/dev/mockNui";
import { mockSimInsert } from "@/dev/mockSetup";

/** Inventory SIM cards and the insert call (same callbacks as Settings > SIM). */
export function useSimPicker(enabled: boolean) {
  const dispatch = useAppDispatch();
  const [sims, setSims] = useState<SimItem[] | null>(null);
  const [busySlot, setBusySlot] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => {
    fetchNui<SimListResult>("simList", {}, { mockData: MOCK_SIM_LIST, mockDelay: 400 })
      .then((res) => setSims(res?.ok ? (res.sims ?? []) : []))
      .catch(() => setSims([]));
  };

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    fetchNui<SimListResult>("simList", {}, { mockData: MOCK_SIM_LIST, mockDelay: 400 })
      .then((res) => live && setSims(res?.ok ? (res.sims ?? []) : []))
      .catch(() => live && setSims([]));
    return () => {
      live = false;
    };
  }, [enabled]);

  const insert = async (slot: number) => {
    if (busySlot !== null) return;
    setBusySlot(slot);
    setError(null);
    try {
      const res = await fetchNui<SimActionResult>("simInsert", { slot }, { mockData: mockSimInsert(slot), mockDelay: 500 });
      if (res?.ok && res.number) {
        dispatch(setSimState(res.sim ?? { number: res.number, disabled: false }));
        dispatch(setPhoneNumber(res.sim?.disabled ? null : res.number));
        dispatch(invalidateContacts());
        dispatch(invalidateChat());
      } else {
        setError(res?.error ?? "UI_SIM_INSERT_FAILED");
        refresh();
      }
    } catch {
      setError("UI_SIM_INSERT_FAILED");
    } finally {
      setBusySlot(null);
    }
  };

  return { sims, busySlot, error, insert };
}
