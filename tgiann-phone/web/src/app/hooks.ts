import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { isPhoneNumber } from "@/lib/format";
import type { RootState, AppDispatch } from "./store";

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

/** isPhoneNumber with this phone's settings (shortest number, job lines). */
export function usePhoneNumberCheck(): (digits: string) => boolean {
  const minLength = useAppSelector((s) => s.phone.numberMinLength);
  const fixedLines = useAppSelector((s) => s.phone.fixedLines);
  return useCallback((digits: string) => isPhoneNumber(digits, minLength, fixedLines), [minLength, fixedLines]);
}
