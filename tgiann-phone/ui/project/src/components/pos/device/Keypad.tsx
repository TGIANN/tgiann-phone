import { Delete, X } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import Key from "@/components/pos/device/Key";
import { useCanCharge, usePosAmount } from "@/components/pos/device/usePosAmount";

const DIGIT = "text-[2.2vh] font-semibold tabular-nums";

/** 4x4 terminal keypad: digits, backspace, clear (back while picking the customer), close and the wide Charge key. */
export default function Keypad({ busy, onCharge, onBack, onClose }: { busy: boolean; onCharge: () => void; onBack: () => void; onClose: () => void }) {
  const lang = useLang();
  const stage = useAppSelector((s) => s.pos.stage);
  const valid = useCanCharge();
  const { append, backspace, clear } = usePosAmount();
  const locked = stage !== "form" || busy;
  const picking = stage === "pick";
  const digit = (d: string) => (
    <Key key={d} onPress={() => append(d)} disabled={locked} className={DIGIT}>
      {d}
    </Key>
  );

  return (
    <div className="grid h-full grid-cols-4 grid-rows-4 gap-[0.9vh]">
      {["1", "2", "3"].map(digit)}
      <Key tone="fn" onPress={backspace} disabled={locked} label={lang("UI_BILLING_POS_BACKSPACE")}>
        <Delete className="size-[2.2vh]" />
      </Key>
      {["4", "5", "6"].map(digit)}
      <Key tone="amber" onPress={picking ? onBack : clear} disabled={busy || (locked && !picking)} className="text-[2vh] font-bold" label={lang(picking ? "UI_BILLING_POS_BACK" : "UI_BILLING_POS_CLEAR")}>
        C
      </Key>
      {["7", "8", "9"].map(digit)}
      <Key tone="grey" onPress={onClose} label={lang("UI_BILLING_POS_CLOSE")}>
        <X className="size-[2.2vh]" />
      </Key>
      {digit("00")}
      {digit("0")}
      <Key tone="green" onPress={onCharge} disabled={locked || !valid} className="col-span-2 px-[1vh] text-center text-[1.3vh] leading-[1.2] font-bold">
        <span className="line-clamp-2">{lang("UI_BILLING_POS_CHARGE")}</span>
      </Key>
    </div>
  );
}
