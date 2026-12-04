import { AnimatePresence, motion } from "motion/react";
import { Move, RotateCcw } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setMovingPhone } from "@/store/phoneSlice";
import { DEFAULT_PHONE_POS, setPhonePos } from "@/store/settingsSlice";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";

/** Guidance card shown while the player repositions the phone. */
export default function PhoneMover() {
  const dispatch = useAppDispatch();
  const sync = useSyncSettings();
  const lang = useLang();
  const anim = useAnim();
  const moving = useAppSelector((s) => s.phone.movingPhone);

  return (
    <AnimatePresence>
      {moving && (
        <motion.div
          key="phone-mover"
          {...anim.fade}
          className="pointer-events-auto absolute left-1/2 top-[4vh] flex -translate-x-1/2 flex-col items-center gap-[1.6vh] rounded-[1.6vh] border border-white/10 bg-[#16181d] p-[2vh] shadow-[0_1vh_4vh_rgba(0,0,0,0.5)]"
        >
          <span className="flex size-[4.4vh] items-center justify-center rounded-full bg-[#0089ff]">
            <Move className="w-[2.2vh] text-white" strokeWidth={2.2} />
          </span>
          <div className="flex flex-col items-center gap-[0.4vh]">
            <p className="text-[1.7vh] font-semibold text-white">{lang("UI_SET_MOVE_TITLE")}</p>
            <p className="text-[1.4vh] text-white/60">{lang("UI_SET_MOVE_HINT")}</p>
          </div>
          <div className="flex gap-[1vh]">
            <button
              onClick={() => {
                dispatch(setPhonePos({ ...DEFAULT_PHONE_POS }));
                sync();
              }}
              className="flex cursor-pointer items-center gap-[0.8vh] rounded-[1vh] border border-white/10 bg-white/5 px-[1.6vh] py-[0.9vh] text-[1.4vh] font-medium text-white transition duration-150 hover:bg-white/10 active:opacity-60"
            >
              <RotateCcw className="w-[1.6vh]" strokeWidth={2.2} />
              {lang("UI_SET_MOVE_RESET")}
            </button>
            <button
              onClick={() => dispatch(setMovingPhone(false))}
              className="cursor-pointer rounded-[1vh] bg-[#0089ff] px-[2.2vh] py-[0.9vh] text-[1.4vh] font-semibold text-white transition duration-150 hover:brightness-110 active:opacity-70"
            >
              {lang("UI_DONE")}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
