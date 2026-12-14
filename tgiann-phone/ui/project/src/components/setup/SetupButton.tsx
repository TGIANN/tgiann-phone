import type { CSSProperties } from "react";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { cn } from "@/lib/utils";

export const SETUP_ACCENT = "#0089ff";

export interface SetupAction {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}

export function Spinner({ color, track, size = 18 }: { color: string; track: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 animate-spin rounded-full border-solid"
      style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})`, borderWidth: `calc(var(--u) * ${size / 7.5})`, borderColor: track, borderTopColor: color }}
    />
  );
}

/** Filled capsule: the one main action of a setup page. */
export function PrimaryButton({ label, onPress, disabled = false, busy = false }: SetupAction) {
  const t = useSettingsTheme();
  const off = disabled && !busy;
  return (
    <button
      type="button"
      disabled={off}
      aria-busy={busy}
      onClick={busy ? undefined : onPress}
      className={cn(
        "flex h-[calc(var(--u)*52)] w-full items-center justify-center gap-[calc(var(--u)*10)] rounded-full bg-[var(--btn-bg)] text-[calc(var(--u)*17)] font-semibold text-[var(--btn-fg)] outline-none transition-[transform,background-color,color,box-shadow,translate,scale,rotate] duration-150",
        "",
        off ? "cursor-default" : "cursor-pointer hover:bg-[var(--btn-hover)] active:scale-97",
        busy && "cursor-progress"
      )}
      style={
        {
          "--btn-bg": off ? t.divider : SETUP_ACCENT,
          "--btn-hover": "#1f95ff",
          "--btn-fg": off ? t.muted : "#ffffff",
          "--btn-ring": "rgba(0,137,255,0.35)",
        } as CSSProperties
      }
    >
      {busy && <Spinner color="#ffffff" track="rgba(255,255,255,0.3)" />}
      <span>{label}</span>
    </button>
  );
}

/** Plain text action under the primary button. */
export function SecondaryButton({ label, onPress, disabled = false }: SetupAction) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPress}
      className="flex h-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full px-[calc(var(--u)*16)] text-[calc(var(--u)*16)] font-medium text-[var(--sec-fg)] outline-none transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-75 active:scale-97 disabled:cursor-default disabled:opacity-40"
      style={{ "--sec-fg": SETUP_ACCENT } as CSSProperties}
    >
      {label}
    </button>
  );
}
