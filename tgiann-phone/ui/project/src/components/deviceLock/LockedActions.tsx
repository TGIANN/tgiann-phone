import { AnimatePresence, motion } from "motion/react";
import { CardSim, CircleAlert, CircleCheck, Trash2 } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import Dialog from "@/components/Dialog";
import ListRow from "@/components/common/ListRow";
import { InsetCard } from "@/components/common/InsetGroup";
import { LIST_INSET } from "@/components/common/listTheme";
import DeviceButton from "@/components/deviceLock/DeviceButton";
import { useEjectSim } from "@/components/deviceLock/useEjectSim";
import { DEVICE_LOCK_LIST, DEVICE_LOCK_THEME, DL } from "@/components/deviceLock/deviceLockTheme";

interface LockedActionsProps {
  onSignIn: () => void;
  onErase: () => void;
}

export default function LockedActions({ onSignIn, onErase }: LockedActionsProps) {
  const t = useLang();
  const anim = useAnim();
  const hasSim = useAppSelector((s) => s.phone.lockedHasSim);
  const sim = useEjectSim();
  const notice = sim.error ? { key: `e:${sim.error}`, text: t(sim.error), color: DL.danger, Icon: CircleAlert } : sim.done ? { key: "done", text: t("UI_DEVICE_EJECT_DONE"), color: DL.success, Icon: CircleCheck } : null;

  return (
    <>
      <div className="flex flex-col gap-[calc(var(--u)*12)]">
        <DeviceButton tone="accent" onClick={onSignIn}>
          {t("UI_DEVICE_SIGN_IN_AGAIN")}
        </DeviceButton>
        <InsetCard theme={DEVICE_LOCK_LIST} metrics={LIST_INSET} dividers>
          <ListRow
            theme={DEVICE_LOCK_LIST}
            metrics={LIST_INSET}
            icon={Trash2}
            iconBg={DL.dangerTint}
            iconColor={DL.danger}
            title={t("UI_DEVICE_ERASE")}
            description={t("UI_DEVICE_ERASE_ROW_DESC")}
            danger
            onPress={onErase}
          />
          {hasSim && (
            <ListRow
              theme={DEVICE_LOCK_LIST}
              metrics={LIST_INSET}
              icon={CardSim}
              iconBg={DL.button}
              iconColor={DL.text}
              title={t("UI_DEVICE_EJECT_SIM")}
              chevron={false}
              disabled={sim.busy}
              trailing={
                sim.busy ? (
                  <span className="size-[calc(var(--u)*18)] shrink-0 animate-spin rounded-full border-[calc(var(--u)*2)]" style={{ borderColor: DL.border, borderTopColor: DL.text }} />
                ) : undefined
              }
              onPress={sim.askConfirm}
            />
          )}
        </InsetCard>
        <div className="flex min-h-[calc(var(--u)*20)] justify-center" role="status" aria-live="polite">
          <AnimatePresence initial={false} mode="wait">
            {notice && (
              <motion.p key={notice.key} {...anim.crossfade} className="flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium" style={{ color: notice.color }}>
                <notice.Icon className="w-[calc(var(--u)*15)] shrink-0" strokeWidth={2.2} />
                {notice.text}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
      <Dialog
        open={sim.confirmOpen}
        title={t("UI_DEVICE_EJECT_TITLE")}
        message={t("UI_DEVICE_EJECT_DESC")}
        theme={DEVICE_LOCK_THEME}
        onClose={sim.closeConfirm}
        actions={[
          { label: t("UI_CANCEL"), onPress: sim.closeConfirm },
          { label: t("UI_DEVICE_EJECT_ACTION"), onPress: sim.eject, bold: true },
        ]}
      />
    </>
  );
}
