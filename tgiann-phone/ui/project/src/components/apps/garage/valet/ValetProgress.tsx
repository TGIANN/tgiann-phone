import { motion } from "motion/react";
import { CarFront, Check, CircleAlert, MapPin, Warehouse } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useAppSelector } from "@/app/hooks";
import { formatMoney } from "@/lib/money";
import { errorText } from "@/components/apps/garage/vehicleText";
import type { ValetJob } from "@/components/apps/garage/garageStore";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";

const TRACK = 190;
const CAR = 30;

interface ValetProgressProps {
  job: ValetJob;
  name: string;
  t: GarageTheme;
  onLocate: () => void;
  onDone: () => void;
}

const BUTTON = "flex h-[calc(var(--u)*50)] flex-1 cursor-pointer items-center justify-center rounded-full text-[calc(var(--u)*15)] font-semibold transition duration-150 hover:opacity-90 active:scale-97";

/** Garage pin, road and you: the car shuttles along while the valet runs, then the sheet lands on arrived or failed. */
export default function ValetProgress({ job, name, t, onLocate, onDone }: ValetProgressProps) {
  const lang = useLang();
  const anim = useAnim();
  const dict = useAppSelector((s) => s.lang.dict);
  const moving = anim.dur(1) > 0;
  const tone = job.phase === "arrived" ? t.state.garaged : job.phase === "failed" ? { fg: t.danger, bg: t.dark ? "rgba(255,69,58,0.16)" : "rgba(255,59,48,0.12)" } : t.state.out;

  const title = job.phase === "sending" ? lang("UI_GARAGE_VALET_ON_WAY") : job.phase === "arrived" ? lang("UI_GARAGE_VALET_ARRIVED", name) : lang("UI_GARAGE_VALET_FAILED");
  const body =
    job.phase === "sending"
      ? lang("UI_GARAGE_VALET_ON_WAY_HINT", name)
      : job.phase === "arrived"
        ? lang("UI_GARAGE_VALET_ARRIVED_HINT")
        : `${errorText(job.error, dict)} ${lang("UI_GARAGE_VALET_REFUND")}`;

  return (
    <div className="flex flex-col items-center gap-[calc(var(--u)*16)] px-[calc(var(--u)*20)] pt-[calc(var(--u)*6)]">
      {job.phase === "sending" ? (
        <div className="relative flex h-[calc(var(--u)*72)] items-center" style={{ width: `calc(var(--u) * ${TRACK + 64})` }}>
          <span className="z-10 flex size-[calc(var(--u)*32)] items-center justify-center rounded-full" style={{ background: t.control, color: t.muted }}>
            <Warehouse className="size-[calc(var(--u)*16)]" strokeWidth={2.2} />
          </span>
          <span className="mx-[calc(var(--u)*-2)] h-0 flex-1 border-t-[calc(var(--u)*2)] border-dashed" style={{ borderColor: t.divider }} />
          <span className="z-10 flex size-[calc(var(--u)*32)] items-center justify-center rounded-full" style={{ background: tone.bg, color: tone.fg }}>
            <MapPin className="size-[calc(var(--u)*16)]" strokeWidth={2.4} />
          </span>
          <motion.span
            className="absolute top-[calc(var(--u)*21)] z-20 flex items-center justify-center rounded-full"
            style={{ left: `calc(var(--u) * ${32 - CAR / 2})`, width: `calc(var(--u) * ${CAR})`, height: `calc(var(--u) * ${CAR})`, background: t.accent, color: "#fff", boxShadow: `0 calc(var(--u)*4) calc(var(--u)*12) ${t.accentSoft}` }}
            animate={{ transform: moving ? ["translateX(calc(var(--u) * 0))", `translateX(calc(var(--u) * ${TRACK}))`] : `translateX(calc(var(--u) * ${TRACK / 2}))` }}
            transition={moving ? { duration: 1.8, ease: "easeInOut", repeat: Infinity, repeatType: "reverse" } : { duration: 0 }}
          >
            <CarFront className="size-[calc(var(--u)*16)]" strokeWidth={2.3} />
          </motion.span>
        </div>
      ) : (
        <motion.span {...anim.popIn} className="mt-[calc(var(--u)*6)] flex size-[calc(var(--u)*64)] items-center justify-center rounded-full" style={{ background: tone.bg, color: tone.fg }}>
          {job.phase === "arrived" ? <Check className="size-[calc(var(--u)*32)]" strokeWidth={2.8} /> : <CircleAlert className="size-[calc(var(--u)*30)]" strokeWidth={2.4} />}
        </motion.span>
      )}
      <div className="flex flex-col items-center gap-[calc(var(--u)*6)] text-center">
        <p className="text-[calc(var(--u)*20)] leading-[calc(var(--u)*25)] font-bold tracking-[-0.01em]" style={{ color: t.text }}>
          {title}
        </p>
        <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
          {body}
        </p>
        {job.phase === "arrived" && typeof job.charged === "number" && (
          <p className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium tabular-nums" style={{ color: t.faint }}>
            {lang("UI_GARAGE_VALET_CHARGED", formatMoney(job.charged))}
          </p>
        )}
      </div>
      {job.phase !== "sending" && (
        <div className="mt-[calc(var(--u)*6)] flex w-full gap-[calc(var(--u)*10)]">
          {job.phase === "arrived" && (
            <button type="button" onClick={onLocate} className={BUTTON} style={{ background: t.accentSoft, color: t.accent }}>
              {lang("UI_GARAGE_PRIMARY_LOCATE")}
            </button>
          )}
          <button type="button" onClick={onDone} className={BUTTON} style={{ background: job.phase === "arrived" ? t.accent : t.control, color: job.phase === "arrived" ? "#ffffff" : t.text }}>
            {lang(job.phase === "arrived" ? "UI_DONE" : "UI_GARAGE_CLOSE")}
          </button>
        </div>
      )}
    </div>
  );
}
