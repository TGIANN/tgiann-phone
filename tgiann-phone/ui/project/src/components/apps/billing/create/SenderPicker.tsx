import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { senderKey, setDraftSender } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { SENDER_ICON } from "@/components/apps/billing/billingUtils";
import ChipPicker from "@/components/apps/billing/ChipPicker";

/** Chips for every name the player can bill as; the selection pill slides between them. */
export default function SenderPicker() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const senders = useAppSelector((s) => s.billing.senders);
  const selected = useAppSelector((s) => s.billing.draft.senderKey);

  const options = senders.map((sender) => ({
    key: senderKey(sender),
    label: sender.type === "player" ? lang("UI_BILLING_AS_PERSONAL") : sender.label,
    icon: SENDER_ICON[sender.type],
  }));

  return <ChipPicker options={options} value={selected} onChange={(key) => dispatch(setDraftSender(key))} />;
}
