import { motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { selectAccount } from "@/store/bankSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useSnapCarousel } from "@/hooks/useSnapCarousel";
import BankCard from "@/components/apps/bank/BankCard";
import type { BankAccount } from "@/types/bank";

const TIER_KEY: Record<BankAccount["type"], string> = {
  player_main: "UI_BANK_TIER_MAIN",
  player_shared: "UI_BANK_TIER_SHARED",
  job: "UI_BANK_TIER_JOB",
  gang: "UI_BANK_TIER_GANG",
  ownable: "UI_BANK_TIER_OWNABLE",
};

/** Page dots in design units: 6u dots 6u apart, the selected one a 16u pill that slides over its dot while later dots make room. */
const DOT_GAP = 6;
const DOT_STEP = 12;
const DOT_GROW = 10;
const dotX = (i: number, selected: number) => i * DOT_STEP + (i > selected ? DOT_GROW : 0);
const dotUnits = (n: number) => `calc(var(--u) * ${n})`;
const measureViewport = (el: HTMLElement) => el.clientWidth;

/** Every account as a card on one draggable track: 1:1 while dragging, projected snap on release, dots mirror the index. */
export default function BankCardCarousel({ onCardPress }: { onCardPress?: () => void }) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const accounts = useAppSelector((s) => s.bank.accounts);
  const selectedIban = useAppSelector((s) => s.bank.selectedIban);
  const index = Math.max(0, accounts.findIndex((acc) => acc.iban === selectedIban));
  const count = accounts.length;
  const { viewport, x, step: width, dragged, panHandlers } = useSnapCarousel<HTMLDivElement>({
    count,
    index,
    onIndexChange: (next) => {
      const account = accounts[next];
      if (account && account.iban !== selectedIban) dispatch(selectAccount(account.iban));
    },
    transition: anim.bankSnap.transition,
    measure: measureViewport,
  });

  return (
    <div className="flex flex-col gap-[calc(var(--u)*6)]">
      <div ref={viewport} className="w-full overflow-hidden">
        <motion.div className="flex" style={{ x, touchAction: "pan-y" }} {...panHandlers}>
          {accounts.map((account) => (
            <div key={account.iban} className="shrink-0 px-[calc(var(--u)*1)]" style={{ width: width || "100%" }}>
              <BankCard
                account={account}
                tierLabel={account.name?.trim() ? account.name : lang(TIER_KEY[account.type])}
                balanceLabel={lang("UI_BANK_BALANCE")}
                frozenLabel={lang("UI_BANK_FROZEN")}
                copiedLabel={lang("UI_BANK_COPIED")}
                hideLabel={lang("UI_BANK_SET_HIDE_BALANCE")}
                onPress={() => {
                  if (!dragged.current) onCardPress?.();
                }}
              />
            </div>
          ))}
        </motion.div>
      </div>
      {count > 1 && (
        <div className="relative mx-auto h-[calc(var(--u)*14)]" style={{ width: dotUnits(count * DOT_STEP - DOT_GAP + DOT_GROW) }}>
          {accounts.map((account, i) => (
            <motion.button
              key={account.iban}
              type="button"
              onClick={() => dispatch(selectAccount(account.iban))}
              className="absolute top-0 left-0 flex h-full w-[calc(var(--u)*6)] cursor-pointer items-center"
              initial={false}
              animate={{ x: dotUnits(dotX(i, index)) }}
              transition={anim.bankThumb.transition}
            >
              <span className="block size-[calc(var(--u)*6)] rounded-full" style={{ background: "rgba(255,255,255,0.3)" }} />
            </motion.button>
          ))}
          <motion.span
            aria-hidden
            className="pointer-events-none absolute top-[calc(var(--u)*4)] left-0 h-[calc(var(--u)*6)] w-[calc(var(--u)*16)] rounded-full"
            style={{ background: "#ffffff" }}
            initial={false}
            animate={{ x: dotUnits(dotX(index, index)) }}
            transition={anim.bankThumb.transition}
          />
        </div>
      )}
    </div>
  );
}
