import { useEffect, useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { setLockedHasSim } from "@/store/phoneSlice";
import { deviceEjectSim } from "@/components/deviceLock/deviceApi";

const DONE_VISIBLE_MS = 3200;

export function useEjectSim() {
  const dispatch = useAppDispatch();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => setDone(false), DONE_VISIBLE_MS);
    return () => window.clearTimeout(id);
  }, [done]);

  const askConfirm = () => {
    if (busy) return;
    setError(null);
    setConfirmOpen(true);
  };

  const eject = async () => {
    setConfirmOpen(false);
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await deviceEjectSim();
    setBusy(false);
    if (res.ok) {
      dispatch(setLockedHasSim(false));
      setDone(true);
    } else {
      setError(res.error ?? "UI_SIM_REMOVE_FAILED");
    }
  };

  return { confirmOpen, askConfirm, closeConfirm: () => setConfirmOpen(false), eject, busy, error, done };
}
