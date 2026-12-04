import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion, type Transition } from "motion/react";
import { useAnim, type AnimPreset } from "@/lib/anim";
import { numberFormatter, numberTokens, type NumberToken } from "@/lib/numberParts";
import { cn } from "@/lib/utils";

export interface RollingNumberProps {
  value: number;
  locales?: string | string[];
  format?: Intl.NumberFormatOptions;
  prefix?: string;
  suffix?: string;
  className?: string;
  style?: CSSProperties;
  /** Digit roll; defaults to the rollingSlot spring. */
  transition?: Transition;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const offset = (digit: number) => `${-digit}em`;

/**
 * Formatted number that renders as plain text until the value first changes, then rolls each digit on a
 * transform-only column. No DOM reads: every offset is a multiple of 1em.
 */
export default function RollingNumber({ value, locales, format, prefix, suffix, className, style, transition }: RollingNumberProps) {
  const anim = useAnim();
  const [shown, setShown] = useState(value);
  const [start, setStart] = useState<number | null>(null);
  if (value !== shown) {
    setShown(value);
    if (start === null) setStart(shown);
  }

  const formatter = numberFormatter(locales, format);
  const root = cn("whitespace-nowrap tabular-nums", className);
  if (start === null) {
    return (
      <span className={root} style={style}>
        {prefix}
        {formatter.format(value)}
        {suffix}
      </span>
    );
  }

  const from = new Map(numberTokens(formatter, start).map((token) => [token.key, token]));
  const roll = transition ?? anim.rollingSlot.transition;
  return (
    <span className={root} style={style}>
      {prefix}
      <AnimatePresence>
        {numberTokens(formatter, value).map((token) => (
          <Slot key={token.key} token={token} from={from.get(token.key)} enter={anim.rollingSlot} roll={roll} />
        ))}
      </AnimatePresence>
      {suffix}
    </span>
  );
}

function Slot({ token, from, enter, roll }: { token: NumberToken; from?: NumberToken; enter: AnimPreset; roll: Transition }) {
  const initial = from ? false : enter.initial;
  if (token.digit === null) {
    return (
      <motion.span {...enter} initial={initial} className="inline-block">
        {token.text}
      </motion.span>
    );
  }
  const startDigit = from?.digit ?? null;
  return (
    <motion.span {...enter} initial={initial} className="relative inline-block leading-[1em]">
      <span className="invisible">{token.text}</span>
      <span aria-hidden className="absolute inset-0 overflow-hidden">
        <motion.span
          className="absolute inset-x-0 top-0 block text-center"
          initial={startDigit === null ? false : { y: offset(startDigit) }}
          animate={{ y: offset(token.digit) }}
          transition={roll}
        >
          {DIGITS.map((digit) => (
            <span key={digit} className="block h-[1em]">
              {digit}
            </span>
          ))}
        </motion.span>
      </span>
    </motion.span>
  );
}
