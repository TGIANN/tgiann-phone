import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useNuiEvent } from "fivem-nui-react";
import { cn } from "@/lib/utils";

type NotifType = "primary" | "success" | "error";

interface NotifItem {
  id: number;
  text: string;
  type: NotifType;
  time: number;
}

const MAX_NOTIFS = 6;

const accentByType: Record<NotifType, string> = {
  primary: "border-l-[rgba(255,255,255,0.4)]",
  success: "border-l-tgi-green",
  error: "border-l-[#EF4444]",
};

/** In-panel notifications (inventory NotifBox recipe): the HUD is hidden while the
 *  store is open, so core notifications are mirrored here through "shopNotif". */
export default function ShopNotifBox() {
  const [notifs, setNotifs] = useState<NotifItem[]>([]);
  const idRef = useRef(0);

  const remove = useCallback((id: number) => {
    setNotifs((prev) => prev.filter((n) => n.id !== id));
  }, []);

  useNuiEvent<{ text: string; type?: NotifType; time?: number }>("shopNotif", (data) => {
    if (!data?.text) return;
    const id = ++idRef.current;
    const time = data.time && data.time > 0 ? data.time : 5000;
    setNotifs((prev) => [...prev, { id, text: data.text, type: data.type || "primary", time }].slice(-MAX_NOTIFS));
  });

  return (
    <div className="pointer-events-none absolute top-[9vh] left-1/2 z-20 flex flex-col items-center gap-[1vh] -translate-x-1/2">
      <AnimatePresence>
        {notifs.map((notif) => (
          <NotifLine key={notif.id} notif={notif} onDone={remove} />
        ))}
      </AnimatePresence>
    </div>
  );
}

function NotifLine({ notif, onDone }: { notif: NotifItem; onDone: (id: number) => void }) {
  useEffect(() => {
    const timeOut = setTimeout(() => onDone(notif.id), notif.time);
    return () => clearTimeout(timeOut);
  }, [notif.id, notif.time, onDone]);

  return (
    <motion.div
      initial={{ opacity: 0, y: "-3vh", scale: 0.95 }}
      animate={{ opacity: 1, y: "0vh", scale: 1 }}
      exit={{ opacity: 0, y: "-3vh", scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "max-w-[40vh] rounded-[0.5vh] border-l-[0.4vh] bg-[#000000b3] px-[1.5vh] py-[1vh] text-center font-inter text-[1.5vh] text-white",
        accentByType[notif.type]
      )}
    >
      {notif.text}
    </motion.div>
  );
}
