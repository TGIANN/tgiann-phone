import { useState, type ReactNode } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { goHome } from "@/store/phoneSlice";
import {
  calcBackspace,
  calcClear,
  calcClearHistory,
  calcNegate,
  calcDigit,
  calcDot,
  calcEquals,
  calcOp,
  calcPercent,
} from "@/store/calculatorSlice";
import { useKeys } from "@/hooks/useKeys";
import { cn } from "@/lib/utils";
import type { CalcOp } from "@/components/apps/calculator/calc";
import backspaceIcon from "@/assets/calculator/backspace.svg";
import divideIcon from "@/assets/calculator/divide.svg";
import multiplyIcon from "@/assets/calculator/multiply.svg";
import expandIcon from "@/assets/calculator/expand.svg";
import xyIcon from "@/assets/calculator/xy.svg";
import grid8Icon from "@/assets/calculator/grid8.svg";
import dotsIcon from "@/assets/calculator/dots.svg";
import { useLang } from "@/hooks/useLang";
import { copyText } from "@/lib/clipboard";
import Tooltip from "@/components/Tooltip";
import GlassDropdown from "@/components/GlassDropdown";
import CalcHistorySheet from "@/components/apps/calculator/CalcHistorySheet";

interface CalcButtonProps {
  onPress: () => void;
  variant: "num" | "fn" | "equals";
  light: boolean;
  children: ReactNode;
}

function CalcButton({ onPress, variant, light, children }: CalcButtonProps) {
  return (
    <button
      onClick={onPress}
      className={cn(
        "flex size-[calc(var(--u)*82)] items-center justify-center rounded-full cursor-pointer transition duration-100 active:scale-94",
        variant === "equals" && "bg-[#0089ff] text-white shadow-[inset_0_calc(var(--u)*4)_calc(var(--u)*12)_0_rgba(255,255,255,0.25)] hover:brightness-110",
        variant === "num" &&
          (light ? "bg-white text-[#111] hover:bg-[#ececef]" : "bg-[#1f2228] text-white hover:bg-[#272b32]"),
        variant === "fn" &&
          (light ? "bg-[rgba(31,34,40,0.05)] text-[#111] hover:bg-[rgba(31,34,40,0.1)]" : "bg-[#2a2e35] text-white hover:bg-[#343943]")
      )}
    >
      {children}
    </button>
  );
}

export default function CalculatorApp() {
  const dispatch = useAppDispatch();
  const light = useAppSelector((s) => s.settings.theme) === "light";
  const calc = useAppSelector((s) => s.calculator);
  const isActive = useAppSelector((s) => s.phone.activeApp) === "calculator";
  const lang = useLang();
  const [panel, setPanel] = useState<"history" | "menu" | null>(null);

  const digit = (d: string) => dispatch(calcDigit(d));
  const op = (o: CalcOp) => dispatch(calcOp(o));

  useKeys(
    {
      onDigit: (d) => digit(String(d)),
      keys: {
        "+": () => op("+"),
        "-": () => op("-"),
        "*": () => op("×"),
        "/": () => op("÷"),
        "%": () => dispatch(calcPercent()),
        ".": () => dispatch(calcDot()),
        ",": () => dispatch(calcDot()),
        Enter: () => dispatch(calcEquals()),
        "=": () => dispatch(calcEquals()),
        Backspace: () => dispatch(calcBackspace()),
      },
    },
    isActive
  );

  const iconClass = cn("size-[calc(var(--u)*42)] select-none", light && "invert");
  const headerIconClass = cn("size-[calc(var(--u)*20)] select-none", light && "invert");
  const headerBtnClass = cn(
    "flex size-[calc(var(--u)*40)] items-center justify-center rounded-full cursor-pointer transition duration-150 active:scale-92",
    light ? "bg-white hover:bg-[#ececef]" : "bg-[#1f2228] hover:bg-[#272b32]"
  );

  return (
    <div className={cn("absolute inset-0 overflow-hidden", light ? "bg-[#f5f6f8]" : "bg-[#0f1115]")}>
      {/* Header */}
      <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] flex items-center justify-between">
        <button onClick={() => dispatch(goHome())} className={headerBtnClass}>
          <img src={expandIcon} alt="" className={headerIconClass} draggable={false} />
        </button>
        <div className="flex items-center gap-[calc(var(--u)*8)]">
          <Tooltip label={lang("UI_CALC_NEGATE")} asChild>
            <button aria-label={lang("UI_CALC_NEGATE")} onClick={() => dispatch(calcNegate())} className={headerBtnClass}>
              <img src={xyIcon} alt="" className={headerIconClass} draggable={false} />
            </button>
          </Tooltip>
          <Tooltip label={lang("UI_CALC_HISTORY")} asChild>
            <button aria-label={lang("UI_CALC_HISTORY")} onClick={() => setPanel("history")} className={headerBtnClass}>
              <img src={grid8Icon} alt="" className={headerIconClass} draggable={false} />
            </button>
          </Tooltip>
          <Tooltip label={lang("UI_CALC_MORE")} asChild>
            <button aria-label={lang("UI_CALC_MORE")} onClick={() => setPanel(panel === "menu" ? null : "menu")} className={headerBtnClass}>
              <img src={dotsIcon} alt="" className={headerIconClass} draggable={false} />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Display */}
      <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*110)] h-[calc(var(--u)*225)] flex flex-col items-end justify-end gap-[calc(var(--u)*4)]">
        <span className={cn("text-[calc(var(--u)*20)] leading-[calc(var(--u)*26)]", light ? "text-[#111]/50" : "text-white/50")}>
          {calc.previous !== null && calc.op ? `${calc.previous} ${calc.op}` : " "}
        </span>
        <span
          className={cn(
            "max-w-full overflow-hidden text-ellipsis whitespace-nowrap font-medium text-[calc(var(--u)*56)] leading-[calc(var(--u)*64)]",
            light ? "text-[#111]" : "text-white"
          )}
        >
          {calc.current}
        </span>
      </div>

      {/* Keypad */}
      <div className="absolute left-[calc(var(--u)*16)] top-[calc(var(--u)*350)] flex flex-col gap-[calc(var(--u)*10)]">
        <div className="flex gap-[calc(var(--u)*10)]">
          <CalcButton light={light} variant="fn" onPress={() => dispatch(calcClear())}>
            <span className="text-[calc(var(--u)*32)] font-medium">AC</span>
          </CalcButton>
          <CalcButton light={light} variant="fn" onPress={() => dispatch(calcPercent())}>
            <span className="text-[calc(var(--u)*32)] font-medium">%</span>
          </CalcButton>
          <CalcButton light={light} variant="fn" onPress={() => dispatch(calcBackspace())}>
            <img src={backspaceIcon} alt="" className={iconClass} draggable={false} />
          </CalcButton>
          <CalcButton light={light} variant="fn" onPress={() => op("÷")}>
            <img src={divideIcon} alt="" className={iconClass} draggable={false} />
          </CalcButton>
        </div>
        <div className="flex gap-[calc(var(--u)*10)]">
          {["7", "8", "9"].map((d) => (
            <CalcButton key={d} light={light} variant="num" onPress={() => digit(d)}>
              <span className="text-[calc(var(--u)*32)]">{d}</span>
            </CalcButton>
          ))}
          <CalcButton light={light} variant="fn" onPress={() => op("×")}>
            <img src={multiplyIcon} alt="" className={cn(iconClass, "size-[calc(var(--u)*20)]")} draggable={false} />
          </CalcButton>
        </div>
        <div className="flex gap-[calc(var(--u)*10)]">
          {["4", "5", "6"].map((d) => (
            <CalcButton key={d} light={light} variant="num" onPress={() => digit(d)}>
              <span className="text-[calc(var(--u)*32)]">{d}</span>
            </CalcButton>
          ))}
          <CalcButton light={light} variant="fn" onPress={() => op("-")}>
            <span className="text-[calc(var(--u)*32)] font-medium">-</span>
          </CalcButton>
        </div>
        <div className="flex gap-[calc(var(--u)*10)]">
          {["1", "2", "3"].map((d) => (
            <CalcButton key={d} light={light} variant="num" onPress={() => digit(d)}>
              <span className="text-[calc(var(--u)*32)]">{d}</span>
            </CalcButton>
          ))}
          <CalcButton light={light} variant="fn" onPress={() => op("+")}>
            <span className="text-[calc(var(--u)*32)] font-medium">+</span>
          </CalcButton>
        </div>
        <div className="flex gap-[calc(var(--u)*10)]">
          <CalcButton light={light} variant="num" onPress={() => digit("00")}>
            <span className="text-[calc(var(--u)*32)]">00</span>
          </CalcButton>
          <CalcButton light={light} variant="num" onPress={() => digit("0")}>
            <span className="text-[calc(var(--u)*32)]">0</span>
          </CalcButton>
          <CalcButton light={light} variant="num" onPress={() => dispatch(calcDot())}>
            <span className="text-[calc(var(--u)*32)]">.</span>
          </CalcButton>
          <CalcButton light={light} variant="equals" onPress={() => dispatch(calcEquals())}>
            <span className="text-[calc(var(--u)*32)] font-medium">=</span>
          </CalcButton>
        </div>
      </div>
      <GlassDropdown
        open={panel === "menu"}
        onClose={() => setPanel(null)}
        variant={light ? "white" : "glass"}
        className="right-[calc(var(--u)*16)] top-[calc(var(--u)*108)]"
        onSelect={(key) => {
          setPanel(null);
          if (key === "copy") copyText(calc.current);
          else dispatch(calcClearHistory());
        }}
        items={[
          { key: "copy", label: lang("UI_CALC_COPY") },
          { key: "clear", label: lang("UI_CALC_CLEAR_HISTORY") },
        ]}
      />
      <CalcHistorySheet open={panel === "history"} onClose={() => setPanel(null)} />
    </div>
  );
}
