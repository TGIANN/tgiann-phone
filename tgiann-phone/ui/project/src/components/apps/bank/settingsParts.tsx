import type { ReactNode } from "react";
import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import { BANK, BANK_LIST } from "@/components/apps/bank/bankIcons";
import { InsetCard, ListSection } from "@/components/common/InsetGroup";
import ListRow from "@/components/common/ListRow";
import { LIST_COMPACT } from "@/components/common/listTheme";

/** Section label above a card, Settings-app style. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <ListSection title={title} theme={BANK_LIST} metrics={LIST_COMPACT}>
      {children}
    </ListSection>
  );
}

/** Card holding rows; the last row drops its divider. */
export function SettingsCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <InsetCard theme={BANK_LIST} metrics={LIST_COMPACT} className={cn("flex flex-col", className)}>
      {children}
    </InsetCard>
  );
}

interface RowProps {
  icon?: LucideIcon;
  /** Chip color; "gray" = neutral, "green" = accent, "red" = destructive. */
  tone?: "gray" | "green" | "red" | "blue";
  label: string;
  description?: string;
  value?: ReactNode;
  onPress?: () => void;
  toggle?: { on: boolean; onChange: (on: boolean) => void };
  chevron?: boolean;
  divider?: boolean;
  danger?: boolean;
  disabled?: boolean;
}

const CHIP: Record<NonNullable<RowProps["tone"]>, { bg: string; fg: string }> = {
  gray: { bg: "rgba(255,255,255,0.06)", fg: "#ffffff" },
  green: { bg: "rgba(54,255,159,0.12)", fg: BANK.green },
  red: { bg: "rgba(229,35,35,0.15)", fg: BANK.red },
  blue: { bg: "rgba(47,105,255,0.15)", fg: BANK.blue },
};

/** Bank skin of the shared list row: icon chip, label + optional description, value / switch / chevron on the right. */
export function SettingsRow({ icon, tone = "gray", label, description, value, onPress, toggle, chevron = true, divider = true, danger = false, disabled = false }: RowProps) {
  const chip = CHIP[tone];
  return (
    <ListRow
      theme={BANK_LIST}
      metrics={LIST_COMPACT}
      icon={icon}
      iconBg={chip.bg}
      iconColor={chip.fg}
      title={label}
      description={description || undefined}
      value={value || undefined}
      onPress={onPress}
      toggle={toggle}
      trailing={toggle ? <Switch on={toggle.on} /> : undefined}
      chevron={chevron && Boolean(onPress || toggle)}
      divider={divider}
      danger={danger}
      disabled={disabled}
    />
  );
}

/** switch in bank colors; the knob slides with a spring (transform only). */
export function Switch({ on }: { on: boolean }) {
  const anim = useAnim();
  return (
    <span className="relative block h-[calc(var(--u)*24)] w-[calc(var(--u)*42)] shrink-0 rounded-full transition-colors duration-200" style={{ background: on ? BANK.green : "#2c2c2c" }}>
      <motion.span
        className="absolute top-[calc(var(--u)*3)] left-[calc(var(--u)*3)] size-[calc(var(--u)*18)] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.3)]"
        animate={{ x: on ? "calc(var(--u) * 18)" : "calc(var(--u) * 0)" }}
        transition={anim.bankThumb.transition}
      />
    </span>
  );
}
