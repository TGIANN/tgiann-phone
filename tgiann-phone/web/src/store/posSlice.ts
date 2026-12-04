import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { senderKey } from "@/store/billingSlice";
import type { BillingSender } from "@/types/billing";

export type PosStage = "form" | "pick" | "waiting" | "result";
export type PosStatus = "paid" | "declined" | "expired" | "failed";

export interface PosResultPayload {
  requestId: number;
  status: PosStatus;
  error?: string;
}

export interface PosDraft {
  /** senderKey of the picked business. */
  sender: string;
  amount: string;
  label: string;
}

export interface PosState {
  open: boolean;
  senders: BillingSender[];
  /** Seconds the customer has to answer, from the server config. */
  timeout: number;
  stage: PosStage;
  draft: PosDraft;
  /** Charge in flight on the server; null when the charge call itself failed. */
  requestId: number | null;
  /** Amount of the running charge, shown while waiting. */
  charged: number;
  result: { status: PosStatus; error?: string } | null;
}

const initialState: PosState = {
  open: false,
  senders: [],
  timeout: 30,
  stage: "form",
  draft: { sender: "", amount: "", label: "" },
  requestId: null,
  charged: 0,
  result: null,
};

const slice = createSlice({
  name: "pos",
  initialState,
  reducers: {
    openPos: (s, a: PayloadAction<{ senders: BillingSender[]; timeout?: number }>) => {
      s.open = true;
      s.senders = a.payload.senders;
      s.timeout = a.payload.timeout ?? 30;
      s.stage = "form";
      s.draft = { sender: a.payload.senders[0] ? senderKey(a.payload.senders[0]) : "", amount: "", label: "" };
      s.requestId = null;
      s.charged = 0;
      s.result = null;
    },
    closePos: (s) => {
      s.open = false;
      s.requestId = null;
    },
    setPosDraft: (s, a: PayloadAction<Partial<PosDraft>>) => {
      s.draft = { ...s.draft, ...a.payload };
    },
    /** Amount entered; the employee now picks the customer. */
    posPick: (s) => {
      if (s.stage === "form") s.stage = "pick";
    },
    posBack: (s) => {
      if (s.stage === "pick") s.stage = "form";
    },
    posWaiting: (s, a: PayloadAction<{ requestId: number; amount: number }>) => {
      s.stage = "waiting";
      s.requestId = a.payload.requestId;
      s.charged = a.payload.amount;
      s.result = null;
    },
    /** The charge call was refused before any request reached the customer. */
    posChargeFailed: (s, a: PayloadAction<string | undefined>) => {
      s.stage = "result";
      s.requestId = null;
      s.result = { status: "failed", error: a.payload };
    },
    /** Customer outcome; ignored unless it answers the running request. */
    setPosResult: (s, a: PayloadAction<PosResultPayload>) => {
      if (!s.open || s.stage !== "waiting" || s.requestId !== a.payload.requestId) return;
      s.stage = "result";
      s.result = { status: a.payload.status, error: a.payload.error };
    },
    /** Back to the form with the same business, fresh amount. */
    posAgain: (s) => {
      s.stage = "form";
      s.requestId = null;
      s.result = null;
      s.draft.amount = "";
      s.draft.label = "";
    },
  },
});

export const { openPos, closePos, setPosDraft, posPick, posBack, posWaiting, posChargeFailed, setPosResult, posAgain } = slice.actions;
export default slice.reducer;
