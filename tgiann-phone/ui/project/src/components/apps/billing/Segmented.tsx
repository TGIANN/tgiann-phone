import { useAnim } from "@/lib/anim";
import CommonSegmented from "@/components/common/Segmented";
import { BANK_SEGMENTED } from "@/components/apps/bank/bankIcons";

/** Billing skin of the shared segmented control: equal segments, green thumb. */
export default function Segmented<T extends string>({ value, options, onChange, className }: { id?: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; className?: string }) {
  const anim = useAnim();
  return <CommonSegmented value={value} options={options} onChange={onChange} theme={BANK_SEGMENTED} size="sm" transition={anim.bankThumb.transition} className={className} />;
}
