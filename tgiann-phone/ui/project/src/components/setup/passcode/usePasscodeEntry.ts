import { useEffect, useState } from "react";
import { useKeys } from "@/hooks/useKeys";

export const PIN_LENGTH = 4;
const SETTLE_MS = 150;
const MISMATCH_MS = 650;

/** Enter + confirm a passcode; a mismatch shakes and starts over. `onDone` gets the confirmed code. */
export function usePasscodeEntry(onDone: (pin: string) => void) {
  const [first, setFirst] = useState<string | null>(null);
  const [entry, setEntry] = useState("");
  const [wrong, setWrong] = useState(false);

  const onDigit = (digit: number) => {
    if (wrong || entry.length >= PIN_LENGTH) return;
    setEntry(entry + String(digit));
  };

  useEffect(() => {
    if (entry.length < PIN_LENGTH) return;
    const id = setTimeout(() => {
      if (first === null) {
        setFirst(entry);
        setEntry("");
      } else if (entry === first) {
        onDone(entry);
      } else {
        setWrong(true);
      }
    }, SETTLE_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry, first]);

  useEffect(() => {
    if (!wrong) return;
    const id = setTimeout(() => {
      setWrong(false);
      setFirst(null);
      setEntry("");
    }, MISMATCH_MS);
    return () => clearTimeout(id);
  }, [wrong]);

  useKeys({
    onDigit,
    keys: {
      Backspace: () => {
        if (!wrong && entry.length < PIN_LENGTH) setEntry(entry.slice(0, -1));
      },
    },
  });

  return { confirming: first !== null, filled: entry.length, wrong, onDigit };
}
