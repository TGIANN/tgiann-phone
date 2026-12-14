import type { ReactNode } from "react";
import { DollarSign, StickyNote, UserRound, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import SvgIcon from "@/components/SvgIcon";
import { BANK, BANK_ICONS } from "@/components/apps/bank/bankIcons";

/** Section heading with the 22u glyph + one-line description (Figma "Transfer" / "Ask for money" blocks). */
export function BankSection({ icon, title, description, children }: { icon?: string; title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)]">
      <div className="flex items-center gap-[calc(var(--u)*8)]">
        {icon && <SvgIcon svg={icon} className="size-[calc(var(--u)*28)] text-white" />}
        <p className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{title}</p>
      </div>
      {description && (
        <p className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)]" style={{ color: BANK.text70 }}>
          {description}
        </p>
      )}
      {children}
    </div>
  );
}

/** Round pill field: leading glyph, 42u tall, focus ring in the accent, trailing action slot; `invalid` turns it red. */
export function PillField({ icon: Icon, children, trailing, className, invalid = false }: { icon?: LucideIcon; children: ReactNode; trailing?: ReactNode; className?: string; invalid?: boolean }) {
  return (
    <div
      aria-invalid={invalid}
      className={cn(
        "relative flex h-[calc(var(--u)*42)] items-center gap-[calc(var(--u)*10)] overflow-hidden rounded-full border pr-[calc(var(--u)*5)] transition-colors duration-150",
        invalid ? "border-[rgba(229,35,35,0.8)] bg-[rgba(229,35,35,0.08)]" : "border-[rgba(255,255,255,0.1)] focus-within:border-[rgba(54,255,159,0.5)]",
        Icon ? "pl-[calc(var(--u)*14)]" : "pl-[calc(var(--u)*20)]",
        className
      )}
    >
      {Icon && <Icon className="size-[calc(var(--u)*16)] shrink-0 transition-colors duration-150" style={{ color: invalid ? BANK.red : BANK.text50 }} strokeWidth={2} />}
      {children}
      {trailing && <div className="ml-auto flex shrink-0 items-center gap-[calc(var(--u)*4)]">{trailing}</div>}
    </div>
  );
}

/** Small round control inside a pill field (plus / minus / All / contact). */
export function PillAction({ onPress, children, className, wide = false }: { onPress: () => void; children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        "flex h-[calc(var(--u)*32)] cursor-pointer items-center justify-center rounded-full bg-[#222222] text-white transition duration-150 hover:bg-[#2c2c2c] active:scale-92",
        wide ? "px-[calc(var(--u)*14)]" : "w-[calc(var(--u)*32)]",
        className
      )}
    >
      {children}
    </button>
  );
}

const inputClass = "min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] font-normal text-white outline-none placeholder:uppercase placeholder:text-[rgba(255,255,255,0.4)]";

/** Target field: IBAN or phone number, with the contacts picker button. */
export function TargetField({ value, onChange, placeholder, onPick }: { value: string; onChange: (v: string) => void; placeholder: string; onPick: () => void }) {
  return (
    <PillField
      icon={UserRound}
      trailing={
        <PillAction onPress={onPick}>
          <SvgIcon svg={BANK_ICONS.userCheck} className="size-[calc(var(--u)*20)]" />
        </PillAction>
      }
    >
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputClass} spellCheck={false} />
    </PillField>
  );
}

/** Free text note stored with the transfer (max 60 chars). */
export function NoteField({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <PillField icon={StickyNote}>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={60} className={inputClass} spellCheck={false} />
    </PillField>
  );
}

/** Amount field with -/+ steps and All (fills the whole balance). */
export function AmountField({ value, onChange, placeholder, allLabel, max, step = 100 }: { value: number; onChange: (v: number) => void; placeholder: string; allLabel: string; max: number; step?: number }) {
  const set = (next: number) => onChange(Math.max(0, Math.min(999_999_999_999, Math.floor(next))));
  return (
    <PillField
      icon={DollarSign}
      trailing={
        <>
          <PillAction onPress={() => set(value - step)}>
            <SvgIcon svg={BANK_ICONS.minus} className="size-[calc(var(--u)*20)]" />
          </PillAction>
          <PillAction onPress={() => set(value + step)}>
            <SvgIcon svg={BANK_ICONS.plus} className="size-[calc(var(--u)*20)]" />
          </PillAction>
          <PillAction onPress={() => set(max)} wide>
            <span className="text-[calc(var(--u)*15)] leading-none" style={{ color: BANK.text70 }}>
              {allLabel}
            </span>
          </PillAction>
        </>
      }
    >
      <input
        inputMode="numeric"
        value={value === 0 ? "" : String(value)}
        onChange={(e) => set(Number(e.target.value.replace(/\D/g, "") || 0))}
        placeholder={placeholder}
        className={cn(inputClass, "tabular-nums")}
      />
    </PillField>
  );
}

/** Green pill CTA: the badge sits on the left edge, the label is centered in the remaining width. */
export function GreenButton({ label, onPress, disabled = false, icon = BANK_ICONS.dollar, className }: { label: string; onPress: () => void; disabled?: boolean; icon?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      className={cn(
        "relative flex h-[calc(var(--u)*42)] cursor-pointer items-center justify-center rounded-full bg-[#36ff9f] px-[calc(var(--u)*44)] transition duration-150 hover:brightness-105 active:scale-96 disabled:cursor-default disabled:opacity-50",
        className
      )}
    >
      <span className="absolute top-[calc(var(--u)*5)] left-[calc(var(--u)*5)] flex size-[calc(var(--u)*32)] items-center justify-center rounded-full bg-[rgba(0,0,0,0.1)] text-[#262626]">
        <SvgIcon svg={icon} className="size-[calc(var(--u)*22)]" />
      </span>
      <span className="truncate text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-medium text-[#262626]">{label}</span>
    </button>
  );
}

/** Blue text link. */
export function BlueLink({ label, onPress, className }: { label: string; onPress: () => void; className?: string }) {
  return (
    <button type="button" onClick={onPress} className={cn("cursor-pointer text-[calc(var(--u)*15)] leading-none font-medium text-[#2f69ff] transition duration-150 hover:opacity-80 active:opacity-60", className)}>
      {label}
    </button>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px w-full", className)} style={{ background: BANK.line }} />;
}
