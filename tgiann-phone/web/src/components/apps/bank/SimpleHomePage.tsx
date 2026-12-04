import { faArrowUpRightFromSquare, faComments, faPaperPlane } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { useAppDispatch } from "@/app/hooks";
import { setBankTab } from "@/store/bankSlice";
import { openApp } from "@/store/phoneSlice";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import BankCardCarousel from "@/components/apps/bank/BankCardCarousel";
import { BANK } from "@/components/apps/bank/bankIcons";

function Action({ icon, title, text, onPress, trailing }: { icon: IconDefinition; title: string; text: string; onPress: () => void; trailing?: IconDefinition }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*15)] p-[calc(var(--u)*14)] text-left transition duration-150 hover:brightness-125 active:scale-98"
      style={{ background: BANK.bar }}
    >
      <span className="flex size-[calc(var(--u)*40)] shrink-0 items-center justify-center rounded-full bg-[rgba(54,255,159,0.12)]">
        <FaIcon icon={icon} className="size-[calc(var(--u)*17)]" style={{ color: "#36ff9f" }} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium text-white">{title}</span>
        <span className="block text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: BANK.text70 }}>
          {text}
        </span>
      </span>
      {trailing && <FaIcon icon={trailing} className="size-[calc(var(--u)*12)] shrink-0" style={{ color: BANK.text50 }} />}
    </button>
  );
}

/** Home without tgiann-bank: the bank money card, send by number, ask for money from a chat. */
export default function SimpleHomePage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const toTransfer = () => dispatch(setBankTab("transfer"));

  return (
    <div className="flex flex-col gap-[calc(var(--u)*18)] px-[calc(var(--u)*12)] pb-[calc(var(--u)*6)]">
      <div>
        <BankCardCarousel onCardPress={toTransfer} />
      </div>
      <div className="flex flex-col gap-[calc(var(--u)*10)]">
        <Action icon={faPaperPlane} title={lang("UI_BANK_SIMPLE_SEND")} text={lang("UI_BANK_SIMPLE_SEND_DESC")} onPress={toTransfer} />
        <Action icon={faComments} title={lang("UI_BANK_SIMPLE_REQUEST")} text={lang("UI_BANK_SIMPLE_REQUEST_DESC")} onPress={() => dispatch(openApp("messages"))} trailing={faArrowUpRightFromSquare} />
      </div>
    </div>
  );
}
