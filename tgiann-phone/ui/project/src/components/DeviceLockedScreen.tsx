import { useState } from "react";
import { motion } from "motion/react";
import { LockKeyhole } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import LockedActions from "@/components/deviceLock/LockedActions";
import DevicePasswordSheet from "@/components/deviceLock/DevicePasswordSheet";
import type { DeviceAuthMode } from "@/components/deviceLock/deviceApi";
import { DL } from "@/components/deviceLock/deviceLockTheme";
import LostModeLockCard from "@/components/apps/maps/find/lost/LostModeLockCard";

const EMAIL_MARK = "\u0001";

export default function DeviceLockedScreen() {
  const anim = useAnim();
  const t = useLang();
  const email = useAppSelector((s) => s.phone.deviceLockedBy) ?? "";
  const lostMode = useAppSelector((s) => s.phone.lostMode);
  const [sheet, setSheet] = useState<DeviceAuthMode | null>(null);
  const [subBefore, subAfter = ""] = t("UI_DEVICE_LOCKED_SUB", EMAIL_MARK).split(EMAIL_MARK);

  return (
    <div className="phone-screen absolute inset-0 overflow-hidden" style={{ background: DL.bg }}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[calc(var(--u)*420)]" style={{ background: `radial-gradient(ellipse 70% 60% at 50% 0%, ${DL.glow}, rgba(10,132,255,0))` }} />
      <motion.div
        {...anim.unlockEnter}
        className={`absolute inset-0 flex flex-col px-[calc(var(--u)*20)] pb-[calc(var(--u)*34)] ${lostMode ? "pt-[calc(var(--u)*96)]" : "pt-[calc(var(--u)*150)]"}`}
      >
        <div className="flex flex-col items-center px-[calc(var(--u)*12)] text-center">
          {!lostMode && (
            <span
              className="mb-[calc(var(--u)*24)] flex size-[calc(var(--u)*84)] items-center justify-center rounded-[calc(var(--u)*24)] border"
              style={{ background: DL.card, borderColor: DL.border, boxShadow: "0 calc(var(--u)*12) calc(var(--u)*32) rgba(0,0,0,0.35)" }}
            >
              <LockKeyhole className="w-[calc(var(--u)*38)]" style={{ color: DL.text }} strokeWidth={1.8} />
            </span>
          )}
          <h1 className="text-[calc(var(--u)*28)] leading-[calc(var(--u)*34)] font-bold tracking-[calc(var(--u)*-0.4)]" style={{ color: DL.text }}>
            {t("UI_DEVICE_LOCKED")}
          </h1>
          <p className="mt-[calc(var(--u)*10)] max-w-[calc(var(--u)*320)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)] break-words" style={{ color: DL.muted }}>
            {subBefore}
            <span className="font-semibold" style={{ color: DL.text }}>
              {email}
            </span>
            {subAfter}
          </p>
        </div>
        {lostMode && <LostModeLockCard lost={lostMode} className="relative mt-[calc(var(--u)*20)]" />}
        <div className="mt-auto">
          <LockedActions onSignIn={() => setSheet("signIn")} onErase={() => setSheet("erase")} />
        </div>
      </motion.div>
      <DevicePasswordSheet mode={sheet} email={email} onClose={() => setSheet(null)} />
    </div>
  );
}
