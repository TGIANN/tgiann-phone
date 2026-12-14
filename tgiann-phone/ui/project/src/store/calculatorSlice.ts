import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  INITIAL_CALC,
  applyBackspace,
  applyEquals,
  applyNegate,
  applyOp,
  applyPercent,
  inputDigit,
  inputDot,
  type CalcOp,
  type CalcState,
} from "@/components/apps/calculator/calc";

export interface CalcHistoryEntry {
  expr: string;
  result: string;
}

type CalculatorState = CalcState & { history: CalcHistoryEntry[] };

const HISTORY_MAX = 30;

/** The pure steps return a CalcState; the history rides along untouched. */
const keep = (s: CalculatorState, next: CalcState): CalculatorState => ({ ...next, history: s.history });

/** Calculator screen state lives in Redux so it survives backgrounding and
 *  renders identically in the app switcher preview. */
const slice = createSlice({
  name: "calculator",
  initialState: { ...INITIAL_CALC, history: [] } as CalculatorState,
  reducers: {
    calcDigit: (s, a: PayloadAction<string>) => keep(s, inputDigit(s, a.payload)),
    calcDot: (s) => keep(s, inputDot(s)),
    calcOp: (s, a: PayloadAction<CalcOp>) => keep(s, applyOp(s, a.payload)),
    calcEquals: (s) => {
      if (s.op === null || s.previous === null) return s;
      const expr = `${s.previous} ${s.op} ${s.current}`;
      const next = applyEquals(s);
      return { ...next, history: [{ expr, result: next.current }, ...s.history].slice(0, HISTORY_MAX) };
    },
    calcPercent: (s) => keep(s, applyPercent(s)),
    calcNegate: (s) => keep(s, applyNegate(s)),
    calcBackspace: (s) => keep(s, applyBackspace(s)),
    calcClear: (s) => keep(s, INITIAL_CALC),
    /** A history result becomes the number on screen. */
    calcRecall: (s, a: PayloadAction<string>) => keep(s, { ...INITIAL_CALC, current: a.payload, fresh: true }),
    calcClearHistory: (s) => {
      s.history = [];
    },
  },
});

export const { calcDigit, calcDot, calcOp, calcEquals, calcPercent, calcNegate, calcBackspace, calcClear, calcRecall, calcClearHistory } =
  slice.actions;
export default slice.reducer;
