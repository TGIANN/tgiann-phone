import { Check } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { cn } from "@/lib/utils";
import VirtualList from "@/components/VirtualList";
import Segmented from "@/components/apps/billing/Segmented";
import { senderKey } from "@/store/billingSlice";
import { setPosDraft } from "@/store/posSlice";
import { POS } from "@/components/pos/device/tuning";
import type { BillingSender } from "@/types/billing";

/** Business to charge as: segmented for 2-3, a short list otherwise; a single business shows only in the status line. */
export default function SenderPicker() {
  const dispatch = useAppDispatch();
  const senders = useAppSelector((s) => s.pos.senders);
  const value = useAppSelector((s) => s.pos.draft.sender);
  const pick = (sender: string) => dispatch(setPosDraft({ sender }));

  if (senders.length < 2) return null;
  if (senders.length <= 3) {
    return <Segmented value={value} options={senders.map((s) => ({ value: senderKey(s), label: s.label }))} onChange={pick} />;
  }

  const row = (sender: BillingSender) => {
    const key = senderKey(sender);
    const active = key === value;
    return (
      <button
        type="button"
        aria-pressed={active}
        onClick={() => pick(key)}
        className={cn("flex h-[2.6vh] w-full cursor-pointer items-center justify-between gap-[0.8vh] rounded-[0.8vh] px-[0.8vh] text-left transition-colors duration-150 hover:bg-[rgba(255,255,255,0.06)]", active && "bg-[rgba(54,255,159,0.1)]")}
      >
        <span className="flex min-w-0 items-center gap-[0.8vh]">
          <span className="size-[0.8vh] shrink-0 rounded-full" style={{ background: sender.color ?? POS.green }} />
          <span className="truncate text-[1.3vh] font-medium">{sender.label}</span>
        </span>
        {active && <Check className="size-[1.5vh] shrink-0" style={{ color: POS.green }} />}
      </button>
    );
  };

  return <VirtualList items={senders} renderItem={row} estimateSize={29} gap={2} getItemKey={(s) => senderKey(s)} className="h-[8.2vh] w-full" />;
}
