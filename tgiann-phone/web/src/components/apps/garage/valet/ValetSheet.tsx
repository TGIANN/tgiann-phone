import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import ValetQuote from "@/components/apps/garage/valet/ValetQuote";
import ValetProgress from "@/components/apps/garage/valet/ValetProgress";
import { requestValet, useValetQuote } from "@/components/apps/garage/valet/useValet";
import { getGarage, openGarageSheet, setValetJob, useGarage } from "@/components/apps/garage/garageStore";
import { useVehicleActions } from "@/components/apps/garage/useVehicleActions";
import { displayName } from "@/components/apps/garage/vehicleText";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";

/** Valet flow in one sheet: quote -> pay -> on the way -> arrived (or failed with the refund note). Steps crossfade in place. */
export default function ValetSheet({ t }: { t: GarageTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const sheet = useGarage((s) => s.sheet);
  const job = useGarage((s) => s.valetJob);
  const labels = useGarage((s) => s.labels);
  const open = sheet?.kind === "valet";
  // The last plate stays rendered while the sheet slides away
  const [shown, setShown] = useState<string | null>(null);
  if (open && sheet.plate !== shown) setShown(sheet.plate);
  const showJob = job !== null && (job.phase === "sending" || job.plate === shown);
  const plate = showJob ? job.plate : shown;
  const v = useGarage((s) => s.vehicles.find((x) => x.plate === plate));
  const quote = useValetQuote(plate, open && !showJob);
  const actions = useVehicleActions(v);
  const name = v ? displayName(v, labels) : "";

  const close = () => openGarageSheet(null);
  const onClosed = () => {
    const j = getGarage().valetJob;
    if (j && j.phase !== "sending") setValetJob(null);
  };

  const step = showJob ? job.phase : "quote";

  return (
    <Sheet open={open && !!v} onClose={close} theme="garage" title={lang(showJob ? "UI_GARAGE_VALET" : "UI_GARAGE_VALET_TITLE", name)} onExitComplete={onClosed}>
      <div className="relative pb-[calc(var(--u)*34)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div key={step} {...anim.garageStep}>
            {v && showJob ? (
              <ValetProgress
                job={job}
                name={name}
                t={t}
                onLocate={() => {
                  close();
                  void actions.locate();
                }}
                onDone={close}
              />
            ) : (
              v && <ValetQuote v={v} quote={quote} t={t} onConfirm={() => void requestValet(v.plate)} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Sheet>
  );
}
