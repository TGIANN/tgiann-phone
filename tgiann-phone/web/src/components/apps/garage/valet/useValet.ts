import { useEffect, useState } from "react";
import { garageApi } from "@/components/apps/garage/garageApi";
import { getGarage, loadGarage, patchVehicle, setValetJob } from "@/components/apps/garage/garageStore";
import type { ValetQuoteResult } from "@/components/apps/garage/garageTypes";

/** Server quote for one plate, fetched each time the sheet opens on it (`active`); kept while the sheet slides away. */
export function useValetQuote(plate: string | null, active: boolean) {
  const [quote, setQuote] = useState<{ plate: string; res: ValetQuoteResult } | null>(null);

  useEffect(() => {
    if (!plate || !active) return;
    let alive = true;
    void garageApi.valetQuote(plate).then((res) => {
      if (alive) setQuote({ plate, res });
    });
    return () => {
      alive = false;
    };
  }, [plate, active]);

  return quote && quote.plate === plate ? quote.res : null;
}

/** Pays and runs the delivery; the job lives in the store so closing the sheet does not lose it. */
export async function requestValet(plate: string) {
  if (getGarage().valetJob?.phase === "sending") return;
  setValetJob({ plate, phase: "sending" });
  const res = await garageApi.valet(plate);
  if (res.ok) {
    patchVehicle(plate, { state: "out", garage: undefined });
    setValetJob({ plate, phase: "arrived", charged: res.charged });
  } else {
    setValetJob({ plate, phase: "failed", error: res.error });
  }
  void loadGarage();
}
