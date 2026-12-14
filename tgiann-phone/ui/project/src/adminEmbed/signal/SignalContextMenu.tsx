import * as Menu from "@radix-ui/react-dropdown-menu";
import { Ban, Navigation, RadioTower, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ADMIN, type SignalMapAction } from "@/adminEmbed/signal/signalTypes";
import { MENU_CLASS, MENU_ITEM_CLASS, iconStyle, menuStyle } from "@/adminEmbed/signal/styles";
import { useT } from "@/adminEmbed/signal/texts";

function Item({ icon: Icon, label, onSelect }: { icon: LucideIcon; label: string; onSelect: () => void }) {
  return (
    <Menu.Item onSelect={onSelect} className={MENU_ITEM_CLASS}>
      <Icon className="shrink-0" style={{ ...iconStyle, color: ADMIN.text50 }} />
      {label}
    </Menu.Item>
  );
}

/** Map right click menu, anchored at the clicked pixel. */
export default function SignalContextMenu({ at, onClose, onAction }: { at: { left: number; top: number } | null; onClose: () => void; onAction: (action: SignalMapAction) => void }) {
  const t = useT();
  if (!at) return null;
  return (
    <Menu.Root key={`${at.left},${at.top}`} modal={false} open onOpenChange={(next) => !next && onClose()}>
      <Menu.Trigger asChild>
        <span className="pointer-events-none absolute size-0" style={{ left: at.left, top: at.top }} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content side="bottom" align="start" sideOffset={2} collisionPadding={8} onCloseAutoFocus={(e) => e.preventDefault()} className={cn(MENU_CLASS, "w-[24vh]")} style={menuStyle}>
          <Item icon={RadioTower} label={t("UI_ADMIN_SIGNAL_MENU_TOWER")} onSelect={() => onAction("tower")} />
          <Item icon={Ban} label={t("UI_ADMIN_SIGNAL_MENU_ZONE")} onSelect={() => onAction("zone")} />
          <Menu.Separator className="mx-[0.4vh] my-[0.3vh] h-[0.1vh] bg-[rgba(255,255,255,0.08)]" />
          <Item icon={Navigation} label={t("UI_ADMIN_SIGNAL_MENU_TELEPORT")} onSelect={() => onAction("teleport")} />
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
