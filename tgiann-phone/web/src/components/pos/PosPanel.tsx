import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useNuiEvent } from "fivem-nui-react";
import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { senderKey } from "@/store/billingSlice";
import { closePos, openPos, posBack, posChargeFailed, posPick, posWaiting, setPosResult, type PosResultPayload } from "@/store/posSlice";
import PosForm from "@/components/pos/PosForm";
import PosPick from "@/components/pos/PosPick";
import PosResult from "@/components/pos/PosResult";
import DeviceShell from "@/components/pos/device/DeviceShell";
import Keypad from "@/components/pos/device/Keypad";
import ResultKeys from "@/components/pos/device/ResultKeys";
import ScreenWaiting from "@/components/pos/device/ScreenWaiting";
import StatusLine from "@/components/pos/device/StatusLine";
import { canCharge } from "@/components/pos/device/usePosAmount";
import { usePosKeyboard } from "@/components/pos/device/usePosKeyboard";
import type { BillingResult, BillingSender } from "@/types/billing";

type PosChargeResult = BillingResult & { requestId?: number; invoiceId?: number; ref?: string };

/** POS terminal item: charge a picked nearby player in a business name; the customer answers on the phone banner. */
export default function PosPanel() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const open = useAppSelector((s) => s.pos.open);
  const stage = useAppSelector((s) => s.pos.stage);
  const [busy, setBusy] = useState(false);

  useNuiEvent<{ senders?: BillingSender[]; timeout?: number }>("posOpen", (data) => {
    if (data?.senders?.length) dispatch(openPos({ senders: data.senders, timeout: data.timeout }));
  });

  useNuiEvent<PosResultPayload>("posResult", (data) => {
    if (typeof data?.requestId === "number" && data.status) dispatch(setPosResult(data));
  });

  const close = () => {
    dispatch(closePos());
    fetchNui("posClose").catch(() => {});
  };

  const pick = () => {
    const state = store.getState();
    if (state.pos.stage === "form" && canCharge(state)) dispatch(posPick());
  };

  const back = () => dispatch(posBack());

  const charge = async (target: number) => {
    const state = store.getState();
    const { draft, senders, stage: current } = state.pos;
    const sender = senders.find((s) => senderKey(s) === draft.sender);
    const amount = Number(draft.amount);
    if (!sender || busy || current !== "pick" || !canCharge(state)) return;
    setBusy(true);
    try {
      const result = await fetchNui<PosChargeResult>(
        "posCharge",
        { senderType: sender.type, senderId: sender.id, amount, label: draft.label.trim() || undefined, target },
        { mockData: { ok: true, requestId: 1, invoiceId: 1, ref: "INV-0001" }, mockDelay: 400 }
      );
      if (result?.ok && typeof result.requestId === "number") dispatch(posWaiting({ requestId: result.requestId, amount }));
      else dispatch(posChargeFailed(result?.error));
    } catch {
      dispatch(posChargeFailed());
    } finally {
      setBusy(false);
    }
  };

  usePosKeyboard(open, { onCharge: pick, onBack: back, onClose: close });

  const screen = (
    <div className="flex h-full flex-col">
      <StatusLine />
      <div className="relative min-h-0 flex-1">
        <AnimatePresence initial={false}>
          <motion.div key={stage} {...(stage === "pick" ? anim.navPush : anim.crossfade)} className={stage === "pick" ? "absolute inset-0 z-10" : "absolute inset-0"}>
            {stage === "form" && <PosForm />}
            {stage === "pick" && <PosPick busy={busy} onPick={(target) => void charge(target)} />}
            {stage === "waiting" && <ScreenWaiting />}
            {stage === "result" && <PosResult />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );

  const result = stage === "result";
  const keys = (
    <AnimatePresence initial={false}>
      <motion.div key={result ? "result" : "pad"} {...anim.crossfade} className="absolute inset-0">
        {result ? <ResultKeys onClose={close} /> : <Keypad busy={busy} onCharge={pick} onBack={back} onClose={close} />}
      </motion.div>
    </AnimatePresence>
  );

  return (
    <AnimatePresence>
      {open && (
        <div key="pos" className="pointer-events-auto absolute inset-0 z-[60] flex items-center justify-center font-inter text-white antialiased select-none">
          <motion.div {...anim.fade} className="absolute inset-0 bg-[rgba(0,0,0,0.55)]" onClick={close} />
          <DeviceShell screen={screen} keys={keys} />
        </div>
      )}
    </AnimatePresence>
  );
}
