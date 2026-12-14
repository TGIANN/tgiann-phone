import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { POS_STATUS } from "@/components/pos/device/tuning";

/** Status view and message of the finished charge; a charge refused before reaching the customer shows its own reason. */
export function useResultText() {
  const lang = useLang();
  const result = useAppSelector((s) => s.pos.result);
  const requestId = useAppSelector((s) => s.pos.requestId);
  if (!result) return null;
  const view = POS_STATUS[result.status];
  const error = lang(result.error ?? "UI_BILLING_MSG_FAILED");
  const text = result.status !== "failed" ? lang(view.langKey) : requestId === null ? error : lang(view.langKey, error);
  return { status: result.status, view, text };
}
