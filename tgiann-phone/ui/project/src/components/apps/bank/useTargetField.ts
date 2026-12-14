import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { consumePickedNumber, openPicker, type BankPickerTarget } from "@/store/bankSlice";

/** Target text field wired to the contacts picker: a picked number lands in the field. */
export function useTargetField(target: BankPickerTarget) {
  const dispatch = useAppDispatch();
  const picked = useAppSelector((s) => s.bank.pickedNumber);
  const [value, setValue] = useState("");
  const [adopted, setAdopted] = useState(picked);

  // Picked for this field: adopt it while rendering (no extra effect pass)
  if (picked && picked.target === target && picked !== adopted) {
    setAdopted(picked);
    setValue(picked.number);
  }

  useEffect(() => {
    if (picked?.target === target) dispatch(consumePickedNumber());
  }, [picked, target, dispatch]);

  return { value, setValue, pick: () => dispatch(openPicker(target)) };
}
