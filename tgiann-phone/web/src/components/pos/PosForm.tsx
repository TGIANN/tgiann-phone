import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { setPosDraft } from "@/store/posSlice";
import AmountReadout from "@/components/pos/device/AmountReadout";
import SenderPicker from "@/components/pos/device/SenderPicker";
import { POS, POS_LABEL_MAX } from "@/components/pos/device/tuning";

/** Terminal screen while entering a charge: business, amount readout, optional description. */
export default function PosForm() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const label = useAppSelector((s) => s.pos.draft.label);

  return (
    <div className="flex h-full flex-col justify-between gap-[1vh] p-[1.2vh]">
      <SenderPicker />
      <AmountReadout />
      <label className="flex h-[3.2vh] shrink-0 items-center rounded-[0.8vh] px-[1vh] transition-colors duration-150 focus-within:bg-[rgba(255,255,255,0.09)]" style={{ background: "rgba(255,255,255,0.05)", border: `0.1vh solid ${POS.line}` }}>
        <input
          value={label}
          maxLength={POS_LABEL_MAX}
          aria-label={lang("UI_BILLING_POS_LABEL")}
          placeholder={lang("UI_BILLING_POS_LABEL")}
          onChange={(e) => dispatch(setPosDraft({ label: e.target.value }))}
          className="h-full min-w-0 flex-1 bg-transparent text-[1.3vh] text-white outline-none placeholder:text-[rgba(255,255,255,0.3)]"
        />
      </label>
    </div>
  );
}
