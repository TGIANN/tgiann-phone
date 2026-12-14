import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { BillingInvoice } from "@/types/billing";

export interface PaperState {
  open: boolean;
  invoice: BillingInvoice | null;
  /** The viewer is the receiver and can open the invoice on the phone. */
  mine: boolean;
}

const initialState: PaperState = { open: false, invoice: null, mine: false };

const slice = createSlice({
  name: "paper",
  initialState,
  reducers: {
    openPaper: (s, a: PayloadAction<{ invoice: BillingInvoice; mine: boolean }>) => {
      s.open = true;
      s.invoice = a.payload.invoice;
      s.mine = a.payload.mine;
    },
    closePaper: (s) => {
      s.open = false;
    },
  },
});

export const { openPaper, closePaper } = slice.actions;
export default slice.reducer;
