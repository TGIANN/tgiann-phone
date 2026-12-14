import { useEffect, useRef } from "react";
import { faMobileScreenButton } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { closePhone, openPhone } from "@/store/phoneSlice";
import { foldPhone } from "@/store/foldActions";
import { FaIcon } from "@/components/ui/FaIcon";
import { cn } from "@/lib/utils";
import DemoPanel from "@/demo/DemoPanel";

/** config.openPhoneKey: the game's open / close key works on the page too. */
const OPEN_KEY = "F1";
/** config.foldPhoneKey */
const FOLD_KEY = "F7";

/** Website demo overlay next to the app: the package panel and, while the phone is put away, a button to bring it back. */
export default function DemoLayer() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.phone.open);
  // Last rendered state: the keydown that toggles must read the state it toggles from
  const openRef = useRef(open);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === FOLD_KEY) {
        e.preventDefault();
        dispatch(foldPhone());
        return;
      }
      if (e.key !== OPEN_KEY) return;
      e.preventDefault();
      dispatch(openRef.current ? closePhone() : openPhone());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[2147482000] font-[Inter,sans-serif]" style={{ "--u": "calc(75vh / 844)" } as React.CSSProperties}>
      <DemoPanel />
      <button
        type="button"
        onClick={() => dispatch(openPhone())}
        tabIndex={open ? -1 : 0}
        aria-hidden={open}
        className={cn(
          "fixed right-[12vh] bottom-[8vh] flex h-[5vh] cursor-pointer items-center gap-[1.2vh] rounded-full bg-[#32d17f] pr-[1vh] pl-[2.2vh] text-[1.6vh] font-bold text-[#0d1a12] shadow-[0_1vh_3vh_rgba(0,0,0,0.45)] transition-[opacity,transform] duration-200",
          open ? "pointer-events-none translate-y-[1.5vh] opacity-0" : "pointer-events-auto opacity-100"
        )}
      >
        <FaIcon icon={faMobileScreenButton} className="size-[1.7vh]" />
        Open phone
        <span className="flex h-[3vh] min-w-[3.6vh] items-center justify-center rounded-[0.6vh] bg-black/15 px-[0.8vh] text-[1.3vh] font-semibold">{OPEN_KEY}</span>
      </button>
    </div>
  );
}
