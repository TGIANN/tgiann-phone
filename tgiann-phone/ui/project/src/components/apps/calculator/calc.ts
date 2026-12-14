export type CalcOp = "+" | "-" | "×" | "÷";

export interface CalcState {
  /** Digits currently being typed. */
  current: string;
  /** Left operand waiting for the pending operator. */
  previous: number | null;
  op: CalcOp | null;
  /** Next digit replaces `current` instead of appending. */
  fresh: boolean;
}

export const INITIAL_CALC: CalcState = {
  current: "0",
  previous: null,
  op: null,
  fresh: true,
};

const MAX_DIGITS = 12;

function evaluate(a: number, b: number, op: CalcOp): number {
  if (op === "+") return a + b;
  if (op === "-") return a - b;
  if (op === "×") return a * b;
  return b === 0 ? 0 : a / b;
}

/** Trims float noise (0.1+0.2) and caps the display length. */
export function formatResult(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const rounded = Math.round(value * 1e10) / 1e10;
  const text = String(rounded);
  return text.length > MAX_DIGITS + 6 ? rounded.toExponential(6) : text;
}

export function inputDigit(state: CalcState, digit: string): CalcState {
  if (state.fresh) {
    return { ...state, current: digit === "00" ? "0" : digit, fresh: false };
  }
  if (state.current.replace(/\D/g, "").length >= MAX_DIGITS) return state;
  const current = state.current === "0" ? (digit === "00" ? "0" : digit) : state.current + digit;
  return { ...state, current };
}

export function inputDot(state: CalcState): CalcState {
  if (state.fresh) return { ...state, current: "0.", fresh: false };
  if (state.current.includes(".")) return state;
  return { ...state, current: state.current + "." };
}

export function applyOp(state: CalcState, op: CalcOp): CalcState {
  const value = parseFloat(state.current);
  if (state.op !== null && state.previous !== null && !state.fresh) {
    const result = evaluate(state.previous, value, state.op);
    return { current: formatResult(result), previous: result, op, fresh: true };
  }
  return { ...state, previous: value, op, fresh: true };
}

export function applyEquals(state: CalcState): CalcState {
  if (state.op === null || state.previous === null) return state;
  const result = evaluate(state.previous, parseFloat(state.current), state.op);
  return { current: formatResult(result), previous: null, op: null, fresh: true };
}

export function applyPercent(state: CalcState): CalcState {
  return { ...state, current: formatResult(parseFloat(state.current) / 100), fresh: false };
}

/** ± on the number being typed (or the last result). */
export function applyNegate(state: CalcState): CalcState {
  if (state.current === "0") return state;
  const current = state.current.startsWith("-") ? state.current.slice(1) : `-${state.current}`;
  return { ...state, current };
}

export function applyBackspace(state: CalcState): CalcState {
  if (state.fresh) return state;
  const current = state.current.length > 1 ? state.current.slice(0, -1) : "0";
  return { ...state, current };
}
