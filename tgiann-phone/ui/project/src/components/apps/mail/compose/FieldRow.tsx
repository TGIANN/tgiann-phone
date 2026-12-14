import type { ReactNode } from "react";
import { useMailTheme } from "@/components/apps/mail/mailTheme";

/** Composer header row: muted label, then the control, hairline under it. */
export default function FieldRow({ label, children, htmlFor }: { label: string; children: ReactNode; htmlFor?: string }) {
  const t = useMailTheme();
  return (
    <div className="relative flex min-h-[calc(var(--u)*48)] items-center gap-[calc(var(--u)*8)] px-[calc(var(--u)*20)]" style={{ borderBottom: `1px solid ${t.divider}` }}>
      <label htmlFor={htmlFor} className="shrink-0 text-[calc(var(--u)*15)]" style={{ color: t.muted }}>
        {label}
      </label>
      {children}
    </div>
  );
}
