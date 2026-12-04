import { useState } from "react";
import { createPortal } from "react-dom";
import { faCheck, faClock, faDollarSign, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { formatMoney } from "@/lib/money";
import { answerMoneyCard } from "@/lib/chatMoney";
import { FaIcon } from "@/components/ui/FaIcon";
import { useChatAdapter } from "@/components/chat/ChatContext";
import Dialog from "@/components/Dialog";
import { useChatTheme } from "@/components/chat/useChatTheme";
import type { ChatAttachment, ChatMessage } from "@/types/phone";

type MoneyAttachment = Extract<ChatAttachment, { type: "money" }>;

const STATUS = {
  paid: { icon: faCheck, color: "#34c759", key: "UI_MONEY_PAID" },
  pending: { icon: faClock, color: "#ff9f0a", key: "UI_MONEY_PENDING" },
  declined: { icon: faXmark, color: "#ff453a", key: "UI_MONEY_DECLINED" },
  cancelled: { icon: faXmark, color: "#8e8e93", key: "UI_MONEY_CANCELLED" },
} as const;

/** Cash card in a bubble: sent money, or a request the other side pays (after a confirm alert) or turns down. */
export default function MoneyCard({ message, card, own }: { message: ChatMessage; card: MoneyAttachment; own: boolean }) {
  const lang = useLang();
  const { app, useDisplayName } = useChatAdapter();
  const requester = useDisplayName(message.sender);
  const { shape } = useChatTheme();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const status = STATUS[card.status];
  const request = card.mode === "request";
  const open = request && card.status === "pending";

  const answer = async (action: "pay" | "decline" | "cancel") => {
    if (busy) return;
    setBusy(true);
    await answerMoneyCard(app, message, action);
    setBusy(false);
    setConfirm(false);
  };

  const screen = document.querySelector<HTMLElement>(".phone-screen");
  const button = "flex h-[calc(var(--u)*36)] flex-1 cursor-pointer items-center justify-center rounded-full text-[calc(var(--u)*14)] font-semibold transition duration-150 hover:brightness-110 active:scale-96 disabled:cursor-default disabled:opacity-50";

  return (
    <div
      className="w-[calc(var(--u)*236)] overflow-hidden p-[calc(var(--u)*14)] text-white"
      style={{ background: "linear-gradient(145deg, #2c2c2e 0%, #0b0b0c 100%)", borderRadius: `calc(var(--u) * ${shape.cardRadius})`, boxShadow: "inset 0 0 0 calc(var(--u) * 0.5) rgba(255,255,255,0.12)" }}
    >
      <div className="flex items-center gap-[calc(var(--u)*8)]">
        <span className="flex size-[calc(var(--u)*22)] items-center justify-center rounded-full bg-[#34c759]">
          <FaIcon icon={faDollarSign} className="size-[calc(var(--u)*11)]" style={{ color: "#ffffff" }} />
        </span>
        <span className="text-[calc(var(--u)*13)] font-semibold text-white/70">{lang(request ? "UI_MONEY_CARD_REQUEST" : "UI_MONEY_CARD_SENT")}</span>
      </div>
      <p className="mt-[calc(var(--u)*10)] text-[calc(var(--u)*36)] leading-[calc(var(--u)*40)] font-bold tabular-nums">{formatMoney(card.amount)}</p>
      {card.note && <p className="mt-[calc(var(--u)*4)] line-clamp-2 text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] text-white/60">{card.note}</p>}

      {open && !own ? (
        <div className="mt-[calc(var(--u)*12)] flex gap-[calc(var(--u)*8)]">
          <button type="button" disabled={busy} onClick={() => void answer("decline")} className={button} style={{ background: "rgba(255,255,255,0.12)" }}>
            {lang("UI_MONEY_DECLINE")}
          </button>
          <button type="button" disabled={busy} onClick={() => setConfirm(true)} className={button} style={{ background: "#34c759" }}>
            {lang("UI_MONEY_PAY")}
          </button>
        </div>
      ) : (
        <div className="mt-[calc(var(--u)*10)] flex items-center justify-between gap-[calc(var(--u)*8)]">
          <span className="flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*13)] font-medium" style={{ color: status.color }}>
            <FaIcon icon={status.icon} className="size-[calc(var(--u)*12)]" />
            {lang(status.key)}
          </span>
          {open && own && (
            <button type="button" disabled={busy} onClick={() => void answer("cancel")} className="cursor-pointer text-[calc(var(--u)*13)] font-medium text-white/60 transition duration-150 hover:text-white disabled:opacity-50">
              {lang("UI_MONEY_CANCEL")}
            </button>
          )}
        </div>
      )}
      {/* The bubble sits in a moving virtual list: the alert renders on the phone screen */}
      {screen &&
        createPortal(
          <Dialog
            open={confirm}
            title={lang("UI_MONEY_PAY_TITLE", formatMoney(card.amount))}
            message={lang("UI_MONEY_PAY_TEXT", requester, formatMoney(card.amount))}
            onClose={() => setConfirm(false)}
            actions={[
              { label: lang("UI_CANCEL"), onPress: () => setConfirm(false) },
              { label: lang("UI_MONEY_PAY"), onPress: () => void answer("pay"), bold: true, disabled: busy },
            ]}
          />,
          screen
        )}
    </div>
  );
}
