import { Phone, Radar } from "lucide-react";
import { cn } from "@/lib/utils";
import Avatar from "@/components/Avatar";
import { BANK } from "@/components/apps/bank/bankIcons";

export type RecipientKind = "contact" | "nearby" | "number";

/** 38u leading glyph of a recipient: contact avatar, radar for nearby players, phone for a typed number. Green tint when selected. */
export default function RecipientGlyph({ kind, name, avatarUrl, selected = false }: { kind: RecipientKind; name: string; avatarUrl?: string | null; selected?: boolean }) {
  if (kind === "contact") {
    return (
      <span className={cn("flex size-[calc(var(--u)*38)] shrink-0 rounded-full transition-shadow duration-150", selected && "shadow-[0_0_0_calc(var(--u)*2)_#36ff9f]")}>
        <Avatar src={avatarUrl} name={name} initialSize={16} className="size-full" />
      </span>
    );
  }
  const Icon = kind === "nearby" ? Radar : Phone;
  return (
    <span
      className="flex size-[calc(var(--u)*38)] shrink-0 items-center justify-center rounded-full transition-colors duration-150"
      style={selected ? { background: "rgba(54,255,159,0.12)", color: BANK.green } : { background: BANK.grey, color: BANK.text70 }}
    >
      <Icon className="size-[calc(var(--u)*18)]" strokeWidth={2} />
    </span>
  );
}
