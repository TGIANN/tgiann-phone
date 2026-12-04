import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Lock, Snowflake } from "lucide-react";
import RollingNumber from "@/components/common/RollingNumber";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import { copyText } from "@/lib/clipboard";
import { formatBankMoney, maskIban } from "@/lib/bankFormat";
import { moneyNumberProps, moneySymbol } from "@/lib/money";
import { getCardTheme } from "@/lib/cardColor";
import SvgIcon from "@/components/SvgIcon";
import { BANK_CARD_ART, BANK_ICONS } from "@/components/apps/bank/bankIcons";
import { useHideBalance } from "@/components/apps/bank/useHideBalance";
import type { BankAccount } from "@/types/bank";
import Tooltip from "@/components/Tooltip";

/** Masked balance in the server currency: "$ ••••••". */
const hiddenBalance = () => `${moneySymbol()} ••••••`;

/** Red chip replacing the tier / name label while an admin froze the account. */
function FrozenChip({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex items-center gap-[calc(var(--u)*4)] rounded-full bg-[#e52323] px-[calc(var(--u)*8)] py-[calc(var(--u)*4)] text-[calc(var(--u)*11)] leading-none font-semibold tracking-[0.04em] text-white uppercase",
        className,
      )}
    >
      <Snowflake className="size-[calc(var(--u)*11)]" strokeWidth={2.4} />
      {label}
    </span>
  );
}

/** Square translucent control, same recipe as the ATM card buttons (tgiann-bank CreditCardButton). */
function CardButton({
  onPress,
  title,
  children,
}: {
  onPress: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Tooltip label={title} asChild>
      <button
        type="button"
        aria-label={title}
        onClick={(e) => {
          e.stopPropagation();
          onPress();
        }}
        className="flex size-[calc(var(--u)*26)] shrink-0 cursor-pointer items-center justify-center rounded-[calc(var(--u)*6)] bg-[rgba(0,0,0,0.12)] text-current opacity-80 transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-100 active:scale-90"
      >
        {children}
      </button>
    </Tooltip>
  );
}

/** Hide-balance switch, the ATM card's pill: dark track, knob in the card's text color, knob slides with a spring. */
function HideSwitch({
  on,
  onToggle,
  title,
}: {
  on: boolean;
  onToggle: () => void;
  title: string;
}) {
  const anim = useAnim();
  return (
    <Tooltip label={title} asChild>
      <button
        type="button"
        aria-label={title}
        aria-pressed={on}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        className="flex h-[calc(var(--u)*20)] w-[calc(var(--u)*36)] shrink-0 cursor-pointer items-center rounded-full bg-[rgba(0,0,0,0.18)] px-[calc(var(--u)*3)] transition-transform duration-150 active:scale-94"
      >
        <motion.span
          animate={{ x: on ? "calc(var(--u) * 0)" : "calc(var(--u) * 16)" }}
          initial={false}
          transition={anim.bankThumb.transition}
          className="size-[calc(var(--u)*14)] rounded-full bg-current"
        />
      </button>
    </Tooltip>
  );
}

/** Card face: Figma art for the default green card, a flat radial fill for colored job / gang / business cards. */
function CardFace({
  account,
  art,
  className,
}: {
  account: BankAccount;
  art: string;
  className?: string;
}) {
  const theme = getCardTheme(account);
  if (!theme)
    return (
      <img
        src={art}
        alt=""
        draggable={false}
        className={cn("absolute inset-0 size-full", className)}
      />
    );
  return (
    <div
      className={cn("absolute inset-0 size-full", className)}
      style={{
        background: `radial-gradient(60% 80% at 30% 30%, ${theme.glow} 0%, ${theme.glow}00 100%), ${theme.base}`,
      }}
    />
  );
}

/** Big card (Figma 243:1936): FLEECA wordmark, tier, masked IBAN + copy, contactless, balance + hide switch, debit mark. */
export default function BankCard({
  account,
  tierLabel,
  balanceLabel,
  frozenLabel,
  copiedLabel,
  hideLabel,
  onPress,
  className,
}: {
  account: BankAccount;
  tierLabel: string;
  balanceLabel: string;
  frozenLabel: string;
  copiedLabel: string;
  hideLabel: string;
  onPress?: () => void;
  className?: string;
}) {
  const anim = useAnim();
  const [hidden, setHidden] = useHideBalance();
  const [copied, setCopied] = useState(false);
  const theme = getCardTheme(account);
  const locked = account.hideBalance === true;
  const masked = locked || hidden;
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(id);
  }, [copied]);

  const copyIban = () => {
    copyText(account.iban);
    setCopied(true);
  };

  return (
    <div
      onClick={onPress}
      className={cn(
        "relative aspect-[290/155] w-full shrink-0 select-none overflow-hidden rounded-[calc(var(--u)*15)] text-black",
        onPress && "cursor-pointer",
        className,
      )}
      style={{ color: theme?.text }}
    >
      <CardFace account={account} art={BANK_CARD_ART.card} />
      <p className="absolute top-[calc(var(--u)*14)] left-[calc(var(--u)*15)] text-[calc(var(--u)*19)] leading-none font-black tracking-[-0.06em] italic">
        FLEECA
      </p>
      {account.frozen ? (
        <FrozenChip
          label={frozenLabel}
          className="absolute top-[calc(var(--u)*12)] right-[calc(var(--u)*15)]"
        />
      ) : (
        <p className="absolute top-[calc(var(--u)*15)] right-[calc(var(--u)*15)] max-w-[45%] truncate text-[calc(var(--u)*14)] leading-[1.3] font-bold tracking-[0.02em] uppercase">
          {tierLabel}
        </p>
      )}

      <div className="absolute top-1/2 left-[calc(var(--u)*15)] flex items-center gap-[calc(var(--u)*8)] -translate-y-1/2">
        <p className="text-[calc(var(--u)*15)] leading-none whitespace-pre tabular-nums">
          {maskIban(account.iban)}
        </p>
        <CardButton onPress={copyIban} title={copiedLabel}>
          <AnimatePresence mode="popLayout" initial={false}>
            {copied ? (
              <motion.span key="check" {...anim.popIn} className="flex">
                <Check className="size-[calc(var(--u)*13)]" strokeWidth={2.6} />
              </motion.span>
            ) : (
              <motion.span key="copy" {...anim.popIn} className="flex">
                <Copy className="size-[calc(var(--u)*12)]" strokeWidth={2.2} />
              </motion.span>
            )}
          </AnimatePresence>
        </CardButton>
        <AnimatePresence>
          {copied && (
            <motion.span
              key="copied"
              {...anim.bankValue}
              className="text-[calc(var(--u)*12)] leading-none font-medium opacity-80"
            >
              {copiedLabel}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <span className="absolute top-1/2 right-[calc(var(--u)*15)] size-[calc(var(--u)*34)] -translate-y-1/2 rotate-[86.7deg]">
        <SvgIcon svg={BANK_ICONS.wifi} className="size-full" />
      </span>

      <div className="absolute bottom-[calc(var(--u)*15)] left-[calc(var(--u)*15)] flex flex-col gap-[calc(var(--u)*4)]">
        <p className="text-[calc(var(--u)*13)] leading-none opacity-80">
          {balanceLabel}
        </p>
        <div className="flex items-center gap-[calc(var(--u)*8)]">
          <AnimatePresence mode="popLayout" initial={false}>
            {masked ? (
              <motion.p
                key="hidden"
                {...anim.bankValue}
                className="text-[calc(var(--u)*20)] leading-none font-semibold tracking-[-0.01em] tabular-nums"
              >
                {hiddenBalance()}
              </motion.p>
            ) : (
              <motion.p
                key="value"
                {...anim.bankValue}
                className="text-[calc(var(--u)*20)] leading-none font-semibold tracking-[-0.01em] tabular-nums"
              >
                <RollingNumber
                  value={Math.round(account.balance || 0)}
                  {...moneyNumberProps()}
                  transition={anim.bankNumber.transition}
                />
              </motion.p>
            )}
          </AnimatePresence>
          {locked ? (
            <Tooltip label={hideLabel} asChild>
              <span className="flex size-[calc(var(--u)*20)] items-center justify-center rounded-full bg-[rgba(0,0,0,0.18)]">
                <Lock className="size-[calc(var(--u)*10)]" strokeWidth={2.2} />
              </span>
            </Tooltip>
          ) : (
            <HideSwitch
              on={hidden}
              onToggle={() => setHidden(!hidden)}
              title={hideLabel}
            />
          )}
        </div>
      </div>
      <span className="absolute right-[calc(var(--u)*15)] bottom-[calc(var(--u)*15)] text-[calc(var(--u)*15)] leading-none font-black tracking-[0.06em] italic opacity-80">
        DEBIT
      </span>
    </div>
  );
}

/** Slim card (Figma 243:2094) used on the transfer / billings / settings pages. */
export function BankSmallCard({
  account,
  balanceLabel,
  frozenLabel,
  className,
}: {
  account: BankAccount;
  balanceLabel: string;
  frozenLabel?: string;
  className?: string;
}) {
  const [hidden] = useHideBalance();
  const theme = getCardTheme(account);
  const masked = hidden || account.hideBalance === true;
  return (
    <div
      className={cn(
        "relative aspect-[290/56] w-full shrink-0 overflow-hidden rounded-[calc(var(--u)*15)] text-black",
        className,
      )}
      style={{ color: theme?.text }}
    >
      <CardFace account={account} art={BANK_CARD_ART.cardSmall} />
      <div className="absolute inset-y-0 left-[calc(var(--u)*15)] flex flex-col justify-center gap-[calc(var(--u)*4)]">
        <p className="text-[calc(var(--u)*13)] leading-none opacity-80">
          {balanceLabel}
        </p>
        <p className="text-[calc(var(--u)*18)] leading-none font-semibold tabular-nums">
          {masked ? hiddenBalance() : formatBankMoney(account.balance)}
        </p>
      </div>
      {account.frozen && frozenLabel ? (
        <FrozenChip
          label={frozenLabel}
          className="absolute top-1/2 right-[calc(var(--u)*15)] -translate-y-1/2"
        />
      ) : (
        <p className="absolute top-1/2 right-[calc(var(--u)*15)] max-w-[45%] truncate text-[calc(var(--u)*13)] leading-[1.3] font-semibold uppercase -translate-y-1/2">
          {account.name || maskIban(account.iban).slice(-9)}
        </p>
      )}
    </div>
  );
}
