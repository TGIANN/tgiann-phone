import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import GarageList from "@/components/apps/garage/list/GarageList";
import VehicleDetail from "@/components/apps/garage/detail/VehicleDetail";
import RenameDialog from "@/components/apps/garage/detail/RenameDialog";
import ValetSheet from "@/components/apps/garage/valet/ValetSheet";
import ShareSheet from "@/components/apps/garage/share/ShareSheet";
import { closeVehicle, getGarage, loadGarage, openGarageSheet, useGarage } from "@/components/apps/garage/garageStore";
import { useGarageTheme } from "@/components/apps/garage/garageTheme";

/** Scrim over the list while a vehicle is open (the zoom source dims). */
const BEHIND_DIM = 0.2;

/** Garage: the fleet list, a vehicle zooming out of its card into the detail, and the valet / share / rename overlays. */
export default function GarageApp() {
  const t = useGarageTheme();
  const anim = useAnim();
  const origin = useGarage((s) => s.origin);
  const v = useGarage((s) => (s.openPlate ? s.vehicles.find((x) => x.plate === s.openPlate) : undefined));
  // A Garage notification (impounded, valet arrived, shared with you) means the fleet changed server side
  const lastNotif = useAppSelector((s) => s.notif.items.find((n) => n.app === "garage" && n.clickData)?.id ?? null);

  useEffect(() => {
    void loadGarage();
  }, [lastNotif]);

  useHomeEscape(() => {
    const s = getGarage();
    if (s.sheet) openGarageSheet(null);
    else if (s.openPlate) closeVehicle();
    else return false;
    return true;
  });

  const open = v !== undefined;
  const pivot = origin ? `calc(var(--u) * ${origin.x + origin.w / 2}) calc(var(--u) * ${origin.y + origin.h / 2})` : "50% 40%";

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <motion.div className="absolute inset-0" initial={false} animate={open ? anim.garageBehind.covered : anim.garageBehind.top}>
        <GarageList t={t} />
      </motion.div>
      <motion.div className="pointer-events-none absolute inset-0 bg-black" initial={false} animate={{ opacity: open ? BEHIND_DIM : 0 }} transition={anim.garageBehind.top.transition} />
      <AnimatePresence>
        {v && (
          <motion.div key={v.plate} {...anim.garageDetail} className="absolute inset-0 z-10" style={{ transformOrigin: pivot }}>
            <VehicleDetail v={v} origin={origin} t={t} />
          </motion.div>
        )}
      </AnimatePresence>
      <ValetSheet t={t} />
      <ShareSheet t={t} />
      <RenameDialog t={t} />
    </div>
  );
}
