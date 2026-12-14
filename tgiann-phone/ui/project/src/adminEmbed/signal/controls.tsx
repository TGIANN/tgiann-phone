import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import * as Tip from "@radix-ui/react-tooltip";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ADMIN } from "@/adminEmbed/signal/signalTypes";
import { MENU_CLASS, MENU_ITEM_CLASS, menuStyle } from "@/adminEmbed/signal/styles";

export function Tooltip({ label, children, side = "bottom" }: { label: string; children: ReactNode; side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <Tip.Root delayDuration={300}>
      <Tip.Trigger asChild>{children}</Tip.Trigger>
      <Tip.Portal>
        <Tip.Content side={side} sideOffset={6} className="z-[95] rounded-[0.5vh] px-[0.9vh] py-[0.5vh] text-[1.05vh] text-white shadow-[0_0.6vh_2vh_rgba(0,0,0,0.5)]" style={{ background: ADMIN.menu }}>
          {label}
        </Tip.Content>
      </Tip.Portal>
    </Tip.Root>
  );
}

type Variant = "grey" | "secondary" | "danger";

export function Button({ variant = "secondary", className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        "flex h-[3.2vh] cursor-pointer items-center justify-center gap-[0.6vh] rounded-[0.5vh] px-[1.1vh] text-[1.1vh] font-medium transition-[background-color,color,scale] duration-150 active:scale-96 disabled:cursor-default disabled:opacity-50",
        variant === "secondary" && "bg-[#222222] text-white hover:bg-[#333333]",
        variant === "grey" && "bg-transparent text-[rgba(255,255,255,0.6)] hover:bg-[#333333] hover:text-white",
        variant === "danger" && "bg-[rgba(229,35,35,0.15)] text-[#ff8a8a] hover:bg-[rgba(229,35,35,0.25)]",
        className,
      )}
    >
      {children}
    </button>
  );
}

const INPUT_CLASS =
  "h-[3.2vh] min-w-0 rounded-[0.4vh] border px-[1vh] text-[1.15vh] text-white outline-none transition-colors duration-150 placeholder:text-[rgba(255,255,255,0.22)] focus:border-[rgba(54,255,159,0.5)]";
const INPUT_STYLE = { background: "rgba(34,34,34,0.3)", borderColor: ADMIN.border };

/** Text box that saves on Enter or when it loses the focus (one write per edit). */
export function CommitText({ value, onCommit, maxLength, placeholder, label, className }: { value: string; onCommit: (value: string) => void; maxLength: number; placeholder?: string; label: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft.trim() !== "" && draft.trim() !== value) onCommit(draft.trim());
    setDraft(null);
  };
  return (
    <input
      aria-label={label}
      value={draft ?? value}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") setDraft(null);
      }}
      className={cn(INPUT_CLASS, className)}
      style={INPUT_STYLE}
    />
  );
}

/** Whole number box that saves on Enter or blur, clamped to min/max. */
export function CommitNumber({ value, onCommit, min, max, label, className }: { value: number; onCommit: (value: number) => void; min: number; max: number; label: string; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const number = Number(draft);
    if (draft !== null && draft !== "" && Number.isFinite(number)) {
      const clamped = Math.min(max, Math.max(min, Math.round(number)));
      if (clamped !== value) onCommit(clamped);
    }
    setDraft(null);
  };
  return (
    <input
      inputMode="numeric"
      aria-label={label}
      value={draft ?? String(value)}
      maxLength={String(max).length}
      onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ""))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") setDraft(null);
      }}
      className={cn(INPUT_CLASS, "text-right tabular-nums", className)}
      style={INPUT_STYLE}
    />
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative h-[2vh] w-[3.4vh] shrink-0 cursor-pointer rounded-full transition-colors duration-150"
      style={{ background: checked ? ADMIN.green : "#333333" }}
    >
      <span className="absolute top-[0.25vh] left-[0.25vh] size-[1.5vh] rounded-full bg-white transition-transform duration-150" style={{ transform: checked ? "translateX(1.4vh)" : "none" }} />
    </button>
  );
}

/** Dropdown of a few options with a line of description each. */
export function ChoiceMenu({ value, options, onChange }: { value: string; options: { value: string; label: string; description?: string }[]; onChange: (value: string) => void }) {
  const current = options.find((o) => o.value === value);
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="group flex h-[3.2vh] cursor-pointer items-center gap-[0.6vh] rounded-[0.4vh] border px-[1vh] text-[1.1vh] text-white outline-none" style={INPUT_STYLE}>
        {current?.label ?? value}
        <ChevronDown className="transition-transform duration-150 group-data-[state=open]:rotate-180" style={{ width: "1.1vh", height: "1.1vh" }} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} collisionPadding={8} className={cn(MENU_CLASS, "w-[26vh]")} style={menuStyle}>
          {options.map((option) => (
            <Menu.Item key={option.value} onSelect={() => onChange(option.value)} className={MENU_ITEM_CLASS}>
              <span className="flex min-w-0 flex-1 flex-col gap-[0.4vh]">
                <span className="leading-none">{option.label}</span>
                {option.description && (
                  <span className="text-[0.95vh] leading-snug" style={{ color: ADMIN.text50 }}>
                    {option.description}
                  </span>
                )}
              </span>
              {option.value === value && <Check style={{ width: "1.1vh", height: "1.1vh", color: ADMIN.green }} />}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
