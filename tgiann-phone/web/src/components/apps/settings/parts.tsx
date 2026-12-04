import type { LucideIcon } from "lucide-react";
import { CheckCircle2 } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { listTheme, useSettingsTheme } from "@/components/apps/settings/theme";
import { InsetCard, ListSection } from "@/components/common/InsetGroup";
import ListRow from "@/components/common/ListRow";
import { LIST_ROOMY } from "@/components/common/listTheme";
import CopyButton from "@/components/apps/settings/CopyButton";
import GlassButton from "@/components/GlassButton";
import BackChevron from "@/components/BackChevron";

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useSettingsTheme();
  return (
    <ListSection title={title} theme={listTheme(t)} metrics={LIST_ROOMY}>
      {children}
    </ListSection>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  const t = useSettingsTheme();
  return (
    <InsetCard theme={listTheme(t)} metrics={LIST_ROOMY} className={className}>
      {children}
    </InsetCard>
  );
}

interface RowProps {
  icon?: LucideIcon;
  /** Chip color; "gray" uses the theme's neutral chip. */
  iconBg?: string;
  label: string;
  description?: string;
  value?: string;
  onPress?: () => void;
  toggle?: { on: boolean; onChange: (on: boolean) => void };
  chevron?: boolean;
  divider?: boolean;
  danger?: boolean;
}

export function Row({ icon, iconBg = "gray", label, description, value, onPress, toggle, chevron = true, divider = true, danger }: RowProps) {
  const t = useSettingsTheme();
  const gray = iconBg === "gray";
  return (
    <ListRow
      theme={listTheme(t)}
      metrics={LIST_ROOMY}
      icon={icon}
      iconBg={gray ? t.chipBg : iconBg}
      iconColor={gray ? t.chipIcon : "#ffffff"}
      title={label}
      description={description || undefined}
      value={value || undefined}
      onPress={onPress}
      toggle={toggle}
      trailing={toggle ? <Switch on={toggle.on} /> : undefined}
      chevron={chevron}
      divider={divider}
      danger={danger}
    />
  );
}

export function InfoRow({ label, value, divider = true, copy }: { label: string; value: string; divider?: boolean; copy?: string }) {
  const t = useSettingsTheme();
  return (
    <div className="relative flex h-[calc(var(--u)*48)] items-center justify-between gap-[calc(var(--u)*8)]">
      <span className="shrink-0 text-[calc(var(--u)*15)] font-medium" style={{ color: t.text }}>
        {label}
      </span>
      <span className="flex min-w-0 max-w-[60%] items-center gap-[calc(var(--u)*8)]">
        <span className="min-w-0 truncate text-[calc(var(--u)*12)] font-medium" style={{ color: t.muted }}>
          {value}
        </span>
        {copy && <CopyButton text={copy} />}
      </span>
      {divider && <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px" style={{ background: t.divider }} />}
    </div>
  );
}

export function RadioRow({ label, selected, onPress, divider }: { label: string; selected: boolean; onPress: () => void; divider?: boolean }) {
  const t = useSettingsTheme();
  return (
    <div className="relative">
      <button
        onClick={onPress}
        className="flex h-[calc(var(--u)*44)] w-full cursor-pointer items-center justify-between outline-none transition duration-150 active:opacity-60"
      >
        <span className="text-[calc(var(--u)*15)]" style={{ color: t.text }}>
          {label}
        </span>
        <RadioMark selected={selected} />
      </button>
      {divider && <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px" style={{ background: t.divider }} />}
    </div>
  );
}

export function RadioMark({ selected }: { selected: boolean }) {
  const t = useSettingsTheme();
  return selected ? (
    <CheckCircle2 className="w-[calc(var(--u)*18)] shrink-0 text-[#0089ff]" strokeWidth={2.2} />
  ) : (
    <span className="size-[calc(var(--u)*16)] shrink-0 rounded-full border-[calc(var(--u)*1.5)]" style={{ borderColor: t.divider }} />
  );
}

export function Switch({ on }: { on: boolean }) {
  const t = useSettingsTheme();
  return (
    <span
      className="relative h-[calc(var(--u)*20)] w-[calc(var(--u)*38)] shrink-0 rounded-full transition-colors duration-200"
      style={{ background: on ? "#0089ff" : t.divider }}
    >
      <span
        className="absolute top-[calc(var(--u)*2)] left-[calc(var(--u)*2)] size-[calc(var(--u)*16)] rounded-full bg-white shadow-[0_calc(var(--u)*1)_calc(var(--u)*3)_rgba(0,0,0,0.25)] transition-transform duration-200 ease-out"
        style={{ transform: on ? "translateX(calc(var(--u) * 18))" : "translateX(0)" }}
      />
    </span>
  );
}

/** `dark` forces the dark look on a page that is always black (TGI Key). */
export function PageHeader({ title, onBack, dark: forceDark }: { title?: string; onBack: () => void; dark?: boolean }) {
  const t = useSettingsTheme();
  const theme = useAppSelector((s) => (forceDark ? "dark" : s.settings.theme));
  return (
    <div className="relative flex h-[calc(var(--u)*44)] items-center justify-center">
      <div className="absolute left-0">
        <GlassButton variant={theme === "dark" ? "glass" : "white"} onPress={onBack}>
          <BackChevron />
        </GlassButton>
      </div>
      {title && (
        <p className="text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-semibold" style={{ color: forceDark ? "#ffffff" : t.text }}>
          {title}
        </p>
      )}
    </div>
  );
}
