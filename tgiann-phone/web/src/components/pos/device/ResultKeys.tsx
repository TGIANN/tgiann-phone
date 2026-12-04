import { X } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { posAgain } from "@/store/posSlice";
import Key from "@/components/pos/device/Key";
import Receipt from "@/components/pos/device/Receipt";

/** Result stage bottom half: printer slot with the receipt, then New charge and close keys. */
export default function ResultKeys({ onClose }: { onClose: () => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  return (
    <div className="flex h-full flex-col gap-[1vh]">
      <div className="flex min-h-0 flex-1 flex-col">
        <span aria-hidden className="mx-[1.6vh] h-[0.5vh] shrink-0 rounded-full bg-[#050506]" style={{ boxShadow: "inset 0 0.2vh 0.3vh rgba(0,0,0,0.9)" }} />
        <div className="min-h-0 flex-1 overflow-hidden">
          <Receipt />
        </div>
      </div>
      <div className="grid h-[5.6vh] shrink-0 grid-cols-4 gap-[0.9vh]">
        <Key tone="green" onPress={() => dispatch(posAgain())} className="col-span-3 text-[1.5vh] font-bold">
          {lang("UI_BILLING_POS_AGAIN")}
        </Key>
        <Key tone="grey" onPress={onClose} label={lang("UI_BILLING_POS_CLOSE")}>
          <X className="size-[2.2vh]" />
        </Key>
      </div>
    </div>
  );
}
