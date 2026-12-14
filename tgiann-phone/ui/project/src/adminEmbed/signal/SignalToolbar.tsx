import type { ReactNode } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Ban, Building2, ChevronDown, Crosshair, Moon, MousePointer2, PersonStanding, Plus, RadioTower, Sun, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MapStyle } from "@/types/maps";
import { ADMIN, type SignalHereAction, type SignalTool } from "@/adminEmbed/signal/signalTypes";
import { Switch, Tooltip } from "@/adminEmbed/signal/controls";
import { MENU_CLASS, MENU_ITEM_CLASS, iconStyle, menuStyle } from "@/adminEmbed/signal/styles";
import { useT } from "@/adminEmbed/signal/texts";

const BAR_CLASS = "absolute z-[4] flex items-center gap-[0.4vh] rounded-[0.8vh] border p-[0.4vh] [box-shadow:0_0.6vh_2vh_rgba(0,0,0,0.45)]";

function ToolButton({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active?: boolean; onClick: () => void }) {
  return (
    <Tooltip label={label}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        onClick={onClick}
        className={cn(
          "flex size-[3.2vh] cursor-pointer items-center justify-center rounded-[0.5vh] transition-[background-color,color,scale] duration-150 active:scale-94",
          active ? "bg-[#36ff9f] text-[#0b0b0b]" : "text-[rgba(255,255,255,0.6)] hover:bg-[#333333] hover:text-white",
        )}
      >
        <Icon style={{ width: "1.4vh", height: "1.4vh" }} />
      </button>
    </Tooltip>
  );
}

function HereItem({ icon: Icon, label, description, onSelect }: { icon: LucideIcon; label: string; description: string; onSelect: () => void }) {
  return (
    <Menu.Item onSelect={onSelect} className={MENU_ITEM_CLASS}>
      <Icon className="shrink-0" style={{ ...iconStyle, color: ADMIN.text50 }} />
      <span className="flex min-w-0 flex-col gap-[0.4vh]">
        <span className="leading-none">{label}</span>
        <span className="text-[0.95vh] leading-snug" style={{ color: ADMIN.text50 }}>
          {description}
        </span>
      </span>
    </Menu.Item>
  );
}

function Divider() {
  return <span className="mx-[0.4vh] h-[2vh] w-[0.1vh] bg-[rgba(255,255,255,0.08)]" />;
}

function Bar({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div className={cn(BAR_CLASS, className)} style={{ background: ADMIN.card, borderColor: ADMIN.border }}>
      {children}
    </div>
  );
}

/** Map overlays: tools and "add where I stand" on top, the admin's bars, in-game preview and map style at the bottom. */
export default function SignalToolbar({
  tool,
  onTool,
  onAddHere,
  onLocate,
  bars,
  preview,
  onPreview,
  style,
  onStyle,
}: {
  tool: SignalTool;
  onTool: (tool: SignalTool) => void;
  onAddHere: (action: SignalHereAction) => void;
  onLocate: () => void;
  bars: number | null;
  preview: boolean;
  onPreview: (on: boolean) => void;
  style: MapStyle;
  onStyle: (style: MapStyle) => void;
}) {
  const t = useT();
  return (
    <>
      <Bar className="top-[1.6vh] left-[1.6vh]">
        <ToolButton icon={MousePointer2} label={t("UI_ADMIN_SIGNAL_TOOL_SELECT")} active={tool === "select"} onClick={() => onTool("select")} />
        <ToolButton icon={RadioTower} label={t("UI_ADMIN_SIGNAL_TOOL_TOWER")} active={tool === "tower"} onClick={() => onTool("tower")} />
        <ToolButton icon={Ban} label={t("UI_ADMIN_SIGNAL_TOOL_ZONE")} active={tool === "zone"} onClick={() => onTool("zone")} />
        <Divider />
        <Menu.Root modal={false}>
          <Menu.Trigger className="group flex h-[3.2vh] cursor-pointer items-center gap-[0.6vh] rounded-[0.5vh] px-[1vh] text-[1.1vh] text-[rgba(255,255,255,0.7)] outline-none transition-colors duration-150 hover:bg-[#333333] hover:text-white data-[state=open]:bg-[#333333] data-[state=open]:text-white">
            <Plus style={{ width: "1.1vh", height: "1.1vh" }} />
            {t("UI_ADMIN_SIGNAL_ADD_HERE")}
            <ChevronDown className="transition-transform duration-150 group-data-[state=open]:rotate-180" style={{ width: "1.1vh", height: "1.1vh" }} />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content align="start" sideOffset={4} collisionPadding={8} className={cn(MENU_CLASS, "w-[32vh]")} style={menuStyle}>
              <HereItem icon={RadioTower} label={t("UI_ADMIN_SIGNAL_HERE_TOWER")} description={t("UI_ADMIN_SIGNAL_HERE_TOWER_DESC")} onSelect={() => onAddHere("tower")} />
              <HereItem icon={Ban} label={t("UI_ADMIN_SIGNAL_HERE_SPHERE")} description={t("UI_ADMIN_SIGNAL_HERE_SPHERE_DESC")} onSelect={() => onAddHere("sphere")} />
              <HereItem icon={Building2} label={t("UI_ADMIN_SIGNAL_HERE_MLO")} description={t("UI_ADMIN_SIGNAL_HERE_MLO_DESC")} onSelect={() => onAddHere("mlo")} />
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
        <Divider />
        <ToolButton icon={Crosshair} label={t("UI_ADMIN_SIGNAL_LOCATE")} onClick={onLocate} />
        {bars !== null && <span className="px-[0.8vh] text-[1.05vh] tabular-nums" style={{ color: ADMIN.text50 }}>{t("UI_ADMIN_SIGNAL_YOUR_BARS", String(bars))}</span>}
      </Bar>
      <Bar className="bottom-[1.6vh] left-[1.6vh] gap-[1vh] pl-[1.2vh]">
        <PersonStanding style={{ ...iconStyle, color: ADMIN.text50 }} />
        <span className="text-[1.1vh] text-white">{t("UI_ADMIN_SIGNAL_PREVIEW")}</span>
        <Switch checked={preview} onChange={onPreview} label={t("UI_ADMIN_SIGNAL_PREVIEW")} />
        <Divider />
        <ToolButton icon={style === "day" ? Moon : Sun} label={t(style === "day" ? "UI_ADMIN_SIGNAL_STYLE_NIGHT" : "UI_ADMIN_SIGNAL_STYLE_DAY")} onClick={() => onStyle(style === "day" ? "night" : "day")} />
      </Bar>
    </>
  );
}
