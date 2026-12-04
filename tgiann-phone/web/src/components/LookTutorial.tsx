import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import useLocalStorageState from "use-local-storage-state";
import { useNuiEvent } from "fivem-nui-react";
import { faComputerMouse, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useLookHoldKey } from "@/hooks/useLookHoldKey";
import { FaIcon } from "@/components/ui/FaIcon";

/** First time the phone opens: one quiet line on how to keep turning the game camera. */
export default function LookTutorial() {
  const t = useLang();
  const [seen, setSeen] = useLocalStorageState("tgiann-phone.lookTutorial", { defaultValue: false });
  const [lookActive, setLookActive] = useState(false);
  const shown = useAppSelector((s) => s.phone.open && !s.phone.peek && !s.phone.movingPhone && s.phone.lockState === "unlocked");
  const holding = useAppSelector((s) => s.phone.lookHold);
  const visible = !seen && lookActive && shown;
  const key = useLookHoldKey(visible);

  useNuiEvent<{ active?: boolean }>("lookConfig", (data) => setLookActive(data?.active === true));

  useEffect(() => {
    if (holding && visible) setSeen(true);
  }, [holding, visible, setSeen]);

  useEffect(() => {
    if (!visible) return;
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest("[data-look-layer]")) setSeen(true);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [visible, setSeen]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[4vh] z-[6] flex justify-center">
      <AnimatePresence>
        {visible && (
          <motion.div
            key="look-tutorial"
            initial={{ opacity: 0, y: "-1vh" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "-1vh" }}
            transition={{ type: "spring", bounce: 0, duration: 0.3 }}
            className="pointer-events-auto flex h-[4.2vh] items-center gap-[1vh] rounded-full pr-[0.6vh] pl-[1.6vh] text-[1.35vh] font-medium text-white"
            style={{ background: "rgba(18,18,22,0.92)", boxShadow: "0 0.4vh 1.4vh rgba(0,0,0,0.35)" }}
          >
            <FaIcon icon={faComputerMouse} className="size-[1.4vh]" style={{ color: "rgba(255,255,255,0.8)" }} />
            <span>{t("UI_LOOK_TUTORIAL_DRAG")}</span>
            {key && (
              <>
                <span className="text-[rgba(255,255,255,0.45)]">·</span>
                <kbd className="rounded-[0.5vh] bg-[rgba(255,255,255,0.16)] px-[0.7vh] py-[0.15vh] font-sans text-[1.2vh] font-semibold">
                  {key}
                </kbd>
                <span>{t("UI_LOOK_TUTORIAL_HOLD")}</span>
              </>
            )}
            <button
              type="button"
              aria-label={t("UI_LOOK_TUTORIAL_OK")}
              onClick={() => setSeen(true)}
              className="ml-[0.4vh] flex size-[3vh] cursor-pointer items-center justify-center rounded-full text-[rgba(255,255,255,0.6)] transition-colors duration-150 hover:bg-[rgba(255,255,255,0.12)] hover:text-white"
            >
              <FaIcon icon={faXmark} className="size-[1.2vh]" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
