import { useEffect, useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { senderKey } from "@/store/billingSlice";
import { POS } from "@/components/pos/device/tuning";

const clock = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

/** Green terminal header: selected business on the left, wall clock on the right. */
export default function StatusLine() {
  const name = useAppSelector((s) => s.pos.senders.find((x) => senderKey(x) === s.pos.draft.sender)?.label ?? "");
  const [time, setTime] = useState(clock);
  useEffect(() => {
    const id = window.setInterval(() => setTime(clock()), 5000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex h-[2.8vh] shrink-0 items-center justify-between gap-[1vh] border-b px-[1.2vh] text-[1.2vh] leading-none font-semibold" style={{ color: POS.green, borderColor: "rgba(54,255,159,0.3)" }}>
      <span className="truncate uppercase tracking-wide">{name}</span>
      <span className="shrink-0 tabular-nums">{time}</span>
    </div>
  );
}
