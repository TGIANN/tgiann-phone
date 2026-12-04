import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { defineChart } from "@tanstack/charts";
import { pie, polar, radialArc } from "@tanstack/charts/polar";
import { Chart } from "@tanstack/charts/react";
import { Lock } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useAfterFirstFrame } from "@/hooks/useAfterFirstFrame";
import { cn } from "@/lib/utils";
import RollingNumber from "@/components/common/RollingNumber";
import { moneyNumberProps } from "@/lib/money";
import { formatBankMoney } from "@/lib/bankFormat";
import { CATEGORIES, summarize } from "@/components/apps/bank/expensesData";
import PeriodPill from "@/components/apps/bank/PeriodPill";
import { BANK } from "@/components/apps/bank/bankIcons";
import type { BankHistory, BankPeriod } from "@/types/bank";

/** Ring thickness by rank (the biggest slice is the fattest arc), as a fraction of the radius. */
const THICKNESS = [0.2, 0.14, 0.1, 0.08];
const TRACK = 0.06;
const EMPTY_TRACK = 0.11;
/** Donut diameter in u; the legend sits beside it so the block stays this tall. */
export const DONUT_SIZE = 150;

/**
 * Donut (TanStack Charts polar) beside a four-row legend, period pill in the header. `hidden` = balance permission missing.
 * `period` is the one `rows` belong to, so the chart cross-dissolves when that data lands, not when the pill moves.
 */
export default function ExpensesChart({ rows, period, dim, hidden = false }: { rows: BankHistory[]; period: BankPeriod; dim: boolean; hidden?: boolean }) {
  const anim = useAnim();
  const lang = useLang();
  const chartReady = useAfterFirstFrame();
  const { slices, total, net } = useMemo(() => summarize(rows), [rows]);

  const chart = useMemo(() => {
    const visible = slices.filter((s) => s.total > 0);
    const arcs = pie(visible, { value: "total", gapAngle: visible.length > 1 ? 0.05 : 0 });
    const ranked = [...visible].sort((a, b) => b.total - a.total).map((s) => s.id);
    const marks = arcs.map((arc) => {
      const thickness = THICKNESS[Math.min(ranked.indexOf(arc.id), THICKNESS.length - 1)];
      return radialArc([arc], {
        innerRadius: ({ radius }) => radius * (1 - thickness),
        cornerRadius: 3,
        color: "id",
        key: "id",
      });
    });
    return defineChart({
      marks: [
        polar({
          inset: 0,
          radiusRatio: 1,
          marks: [
            radialArc(pie([{ id: "track", total: 1 }], { value: "total" }), {
              innerRadius: ({ radius }) => radius * (1 - (visible.length ? TRACK : EMPTY_TRACK)),
              outerRadius: ({ radius }) => radius * (visible.length ? 1 - THICKNESS[0] / 2 + TRACK / 2 : 1),
              fill: "#2c2c2c",
              key: "id",
            }),
            ...marks,
          ],
          scales: { angle: null, radius: null },
        }),
      ],
      scales: { x: null, y: null },
      guides: false,
      margin: 0,
      color: { domain: CATEGORIES.map((c) => c.id), range: CATEGORIES.map((c) => c.color) },
    });
  }, [slices]);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)]">
      <p className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{lang("UI_BANK_EXPENSES")}</p>
      <PeriodPill />

      <div className="flex items-center gap-[calc(var(--u)*16)]" style={{ height: `calc(var(--u) * ${DONUT_SIZE})` }}>
        <div className="relative shrink-0" style={{ width: `calc(var(--u) * ${DONUT_SIZE})`, height: `calc(var(--u) * ${DONUT_SIZE})` }}>
          <span className="pointer-events-none absolute top-[calc(var(--u)*-20)] right-[calc(var(--u)*-40)] size-[calc(var(--u)*100)] rounded-full bg-[radial-gradient(circle,rgba(54,255,159,0.2),rgba(54,255,159,0)_70%)]" />
          <span className="pointer-events-none absolute bottom-[calc(var(--u)*-30)] left-[calc(var(--u)*-50)] size-[calc(var(--u)*110)] rounded-full bg-[radial-gradient(circle,rgba(229,35,35,0.18),rgba(229,35,35,0)_70%)]" />
          <AnimatePresence initial={false}>
            <motion.div key={hidden ? "hidden" : period} {...anim.bankChart} className={cn("pointer-events-none absolute inset-0 select-none [&_*]:outline-none", dim && "opacity-40")}>
              {chartReady && <Chart definition={chart} aspectRatio={1} initialWidth={DONUT_SIZE} tabIndex={-1} ariaLabel={lang("UI_BANK_EXPENSES")} className="size-full" />}
            </motion.div>
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            {hidden ? (
              <Lock className="size-[calc(var(--u)*20)]" strokeWidth={2} style={{ color: BANK.text50 }} />
            ) : (
              <p className="text-[calc(var(--u)*17)] leading-none font-semibold tracking-[-0.01em] text-white tabular-nums">
                <RollingNumber value={net} {...moneyNumberProps()} transition={anim.bankNumber.transition} />
              </p>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-[calc(var(--u)*12)]">
          {CATEGORIES.map((cat) => {
            const amount = slices.find((s) => s.id === cat.id)?.total ?? 0;
            const pct = total > 0 ? ((amount / total) * 100).toFixed(0) : "0";
            return (
              <div key={cat.id} className="flex items-center gap-[calc(var(--u)*8)]">
                <span className="size-[calc(var(--u)*8)] shrink-0 rounded-[calc(var(--u)*2)]" style={{ background: cat.color }} />
                <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*4)]">
                  <span className="truncate text-[calc(var(--u)*13)] leading-[1.3] text-white">{lang(cat.langKey)}</span>
                  <span className="text-[calc(var(--u)*11)] leading-none tabular-nums" style={{ color: BANK.text50 }}>
                    {hidden ? "••" : `${pct}%`}
                  </span>
                </span>
                <span className="shrink-0 text-[calc(var(--u)*13)] leading-none font-medium text-white tabular-nums">{hidden ? "••••" : formatBankMoney(amount)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
