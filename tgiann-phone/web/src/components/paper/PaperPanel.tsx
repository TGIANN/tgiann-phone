import { AnimatePresence, motion } from "motion/react";
import { useNuiEvent } from "fivem-nui-react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useKeys } from "@/hooks/useKeys";
import { useLang } from "@/hooks/useLang";
import { closePaper, openPaper } from "@/store/paperSlice";
import PaperSheet from "@/components/paper/PaperSheet";
import type { BillingInvoice } from "@/types/billing";

const PILL =
  "flex h-[4.4vh] cursor-pointer items-center justify-center rounded-full px-[2.4vh] text-[1.4vh] font-semibold transition-[background-color,transform,translate,scale,rotate] duration-150 active:scale-96";

/** Printed invoice item: the paper over the game, outside the phone frame. */
export default function PaperPanel() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const open = useAppSelector((s) => s.paper.open);
  const invoice = useAppSelector((s) => s.paper.invoice);
  const mine = useAppSelector((s) => s.paper.mine);

  useNuiEvent<{ invoice?: BillingInvoice; mine?: boolean }>(
    "paperOpen",
    (data) => {
      if (data?.invoice?.id)
        dispatch(
          openPaper({ invoice: data.invoice, mine: data.mine === true }),
        );
    },
  );

  useNuiEvent<void>("paperClose", () => {
    dispatch(closePaper());
  });

  const close = () => {
    dispatch(closePaper());
    fetchNui("paperClose").catch(() => {});
  };
  useKeys({ keys: { Escape: close } }, open);

  const openOnPhone = () => {
    if (!invoice) return;
    dispatch(closePaper());
    fetchNui("paperOpenPhone", { id: invoice.id }).catch(() => {});
  };

  return (
    <AnimatePresence>
      {open && invoice && (
        <div
          key="paper"
          className="pointer-events-auto absolute inset-0 z-[60] flex items-center justify-center font-inter antialiased select-none"
        >
          <motion.div
            {...anim.fade}
            className="absolute inset-0 bg-[rgba(0,0,0,0.55)]"
            onClick={close}
          />
          <motion.div
            initial={{ opacity: 0, transform: "translateY(-6vh)" }}
            animate={{ opacity: 1, transform: "translateY(0vh)" }}
            exit={{
              opacity: 0,
              transform: "translateY(-3vh)",
              transition: { duration: anim.dur(0.15), ease: "easeIn" },
            }}
            transition={anim.alertPop.transition}
            className="relative flex flex-col items-center gap-[2vh]"
          >
            <div className="rotate-[-0.4deg]">
              <PaperSheet invoice={invoice} />
            </div>
            <div className="flex items-center gap-[1.2vh]">
              {mine && (
                <button
                  type="button"
                  onClick={openOnPhone}
                  className={`${PILL} bg-[#36ff9f] text-[#0b0b0b] hover:bg-[#5dffb3]`}
                >
                  {lang("UI_BILLING_PAPER_OPEN_PHONE")}
                </button>
              )}
              <button
                type="button"
                onClick={close}
                className={`${PILL} bg-[#2c2c2e] text-white hover:bg-[#3a3a3c]`}
              >
                {lang("UI_BILLING_PAPER_CLOSE")}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
