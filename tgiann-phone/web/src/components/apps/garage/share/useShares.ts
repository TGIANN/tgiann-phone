import { useEffect, useState } from "react";
import { garageApi } from "@/components/apps/garage/garageApi";
import { patchVehicle } from "@/components/apps/garage/garageStore";
import { garageError, garageToast } from "@/components/apps/garage/useVehicleActions";
import type { ShareEntry } from "@/components/apps/garage/garageTypes";

/** Share list of one plate (fetched when the sheet opens) with add / remove that keep the vehicle's `sharedWith` in sync. */
export function useShares(plate: string | null, active: boolean, doneText: (name: string) => string) {
  const [state, setState] = useState<{ plate: string; list: ShareEntry[] | null; error: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const apply = (p: string, list: ShareEntry[]) => {
    setState({ plate: p, list, error: false });
    patchVehicle(p, { sharedWith: list });
  };

  useEffect(() => {
    if (!plate || !active) return;
    let alive = true;
    void garageApi.shares(plate).then((res) => {
      if (!alive) return;
      if (res.ok) {
        setState({ plate, list: res.list ?? [], error: false });
        patchVehicle(plate, { sharedWith: res.list ?? [] });
      } else setState({ plate, list: null, error: true });
    });
    return () => {
      alive = false;
    };
  }, [plate, active]);

  const list = state && state.plate === plate ? state.list : null;

  const add = async (number: string) => {
    if (!plate || busy) return;
    setBusy("add");
    const res = await garageApi.share(plate, number);
    if (res.ok) {
      const next = await garageApi.shares(plate);
      if (next.ok) {
        const before = new Set((list ?? []).map((s) => s.cid));
        const added = (next.list ?? []).find((s) => !before.has(s.cid));
        apply(plate, next.list ?? []);
        if (added) garageToast(doneText(added.name));
      }
    } else garageError(res.error);
    setBusy(null);
  };

  const remove = async (entry: ShareEntry) => {
    if (!plate || busy) return;
    setBusy(entry.cid);
    const res = await garageApi.unshare(plate, entry.cid);
    if (res.ok) apply(plate, (list ?? []).filter((s) => s.cid !== entry.cid));
    else garageError(res.error);
    setBusy(null);
  };

  return { list, error: state?.plate === plate && state.error, busy, add, remove };
}
