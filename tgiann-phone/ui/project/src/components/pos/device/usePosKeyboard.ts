import store from "@/app/store";
import { useKeys } from "@/hooks/useKeys";
import { posAgain } from "@/store/posSlice";
import { usePosAmount } from "@/components/pos/device/usePosAmount";
import { isButtonTarget, isTypingTarget } from "@/components/pos/device/tuning";

/** Physical keyboard mirror of the keypad; the description field keeps its own digits and Backspace. */
export function usePosKeyboard(open: boolean, { onCharge, onBack, onClose }: { onCharge: () => void; onBack: () => void; onClose: () => void }) {
  const { append, backspace } = usePosAmount();
  const stage = () => store.getState().pos.stage;

  useKeys(
    {
      onDigit: (digit, e) => {
        if (stage() !== "form" || isTypingTarget()) return;
        e.preventDefault();
        append(String(digit));
      },
      keys: {
        Backspace: (e) => {
          if (stage() !== "form" || isTypingTarget()) return;
          e.preventDefault();
          backspace();
        },
        Enter: (e) => {
          if (isButtonTarget() || e.repeat) return;
          e.preventDefault();
          if (stage() === "form") onCharge();
          else if (stage() === "result") store.dispatch(posAgain());
        },
        Escape: () => (stage() === "pick" ? onBack() : onClose()),
      },
    },
    open
  );
}
