import { PencilLine } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import PlateBadge from "@/components/apps/garage/tiles/PlateBadge";
import StatusChip from "@/components/apps/garage/tiles/StatusChip";
import { STATE_LABELS } from "@/components/apps/garage/tiles/stateMeta";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle } from "@/components/apps/garage/garageTypes";

interface IdentityBlockProps {
  v: PhoneVehicle;
  name: string;
  sub: string;
  t: GarageTheme;
  onRename: () => void;
}

/** Name (tap the pencil to rename), model line, then plate and state side by side. */
export default function IdentityBlock({ v, name, sub, t, onRename }: IdentityBlockProps) {
  const lang = useLang();
  return (
    <div className="relative -mt-[calc(var(--u)*18)] flex flex-col items-center gap-[calc(var(--u)*4)] px-[calc(var(--u)*24)] text-center">
      <div className="flex max-w-full items-center gap-[calc(var(--u)*6)] pl-[calc(var(--u)*34)]">
        <h2 className="truncate text-[calc(var(--u)*26)] leading-[calc(var(--u)*32)] font-bold tracking-[-0.02em]" style={{ color: t.text }}>
          {name}
        </h2>
        <IconButton label={lang("UI_GARAGE_RENAME")} size={28} color={t.muted} onClick={onRename} className="hover:bg-[var(--press)]" style={{ "--press": t.press } as React.CSSProperties}>
          <PencilLine className="size-[calc(var(--u)*15)]" strokeWidth={2.2} />
        </IconButton>
      </div>
      {sub && (
        <p className="max-w-full truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
          {sub}
        </p>
      )}
      <div className="mt-[calc(var(--u)*8)] flex flex-wrap items-center justify-center gap-[calc(var(--u)*8)]">
        <PlateBadge plate={v.plate} size="md" />
        <StatusChip kind={v.state} tone={t.state[v.state]} label={lang(STATE_LABELS[v.state])} size="md" />
        {v.shared && <StatusChip kind="shared" tone={t.state.shared} label={lang("UI_GARAGE_SHARED_BY", v.shared.owner)} size="md" className="max-w-[calc(var(--u)*230)]" />}
      </div>
    </div>
  );
}
