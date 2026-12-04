import type { ReactNode } from "react";
import { faCheck, faChevronRight, faSort } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { getAppMeta } from "@/lib/apps";
import { CAMERA_MODE_KEYS, CONTROL_META } from "@/lib/tgiKeyMeta";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { ACTION_CAMERA_MODES, ACTION_CONTROLS, type ActionSlot } from "@/store/tgiKeyTypes";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";

const PILL =
  "flex h-[calc(var(--u)*40)] max-w-[calc(var(--u)*260)] cursor-pointer items-center gap-[calc(var(--u)*8)] rounded-full bg-[rgba(255,255,255,0.14)] px-[calc(var(--u)*16)] text-[calc(var(--u)*15)] font-semibold text-white outline-none transition duration-150 hover:bg-[rgba(255,255,255,0.2)] active:scale-96 data-[state=open]:bg-[rgba(255,255,255,0.2)]";

function MenuPill<T extends string>({ value, options, label, onPick }: { value: T; options: T[]; label: (option: T) => ReactNode; onPick: (option: T) => void }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button type="button" className={PILL}>
          <span className="flex min-w-0 items-center gap-[calc(var(--u)*8)] truncate">{label(value)}</span>
          <FaIcon icon={faSort} className="size-[calc(var(--u)*12)] shrink-0" style={{ color: "rgba(255,255,255,0.6)" }} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="center" animated>
        {options.map((option) => (
          <DropdownMenuItem key={option} role="menuitemradio" aria-checked={option === value} onSelect={() => onPick(option)}>
            <span className="flex min-w-0 flex-1 items-center gap-[calc(var(--u)*8)]">{label(option)}</span>
            <FaIcon icon={faCheck} className="size-[calc(var(--u)*13)]" style={{ color: "#0a84ff", opacity: option === value ? 1 : 0 }} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The one choice an action needs, as an pill under the stage (camera mode, control, app). */
export default function ActionOptionPill({ config, onChange }: { config: ActionSlot; onChange: (patch: Partial<ActionSlot>) => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const nearbyActive = useAppSelector((s) => s.phone.showPhoneNearby.active);

  if (config.action === "camera")
    return <MenuPill value={config.camera} options={ACTION_CAMERA_MODES} label={(mode) => lang(CAMERA_MODE_KEYS[mode])} onPick={(camera) => onChange({ camera })} />;

  if (config.action === "controls")
    return (
      <MenuPill
        value={config.control}
        options={ACTION_CONTROLS.filter((c) => c !== "showNearby" || nearbyActive)}
        label={(control) => (
          <>
            <span className="flex size-[calc(var(--u)*22)] shrink-0 items-center justify-center rounded-[calc(var(--u)*6)]" style={{ background: CONTROL_META[control].color }}>
              <FaIcon icon={CONTROL_META[control].icon} className="size-[calc(var(--u)*11)]" style={{ color: "#ffffff" }} />
            </span>
            <span className="truncate">{lang(CONTROL_META[control].labelKey)}</span>
          </>
        )}
        onPick={(control) => onChange({ control })}
      />
    );

  if (config.action === "openApp")
    return (
      <button type="button" className={PILL} onClick={() => dispatch(pushSettingsPage("actionApp"))}>
        {config.app && <AppTileVisual appId={config.app} className="size-[calc(var(--u)*24)] shrink-0" />}
        <span className="truncate">{config.app ? getAppMeta(config.app).label : lang("UI_ACTION_CHOOSE_APP")}</span>
        <FaIcon icon={faChevronRight} className="size-[calc(var(--u)*11)] shrink-0" style={{ color: "rgba(255,255,255,0.6)" }} />
      </button>
    );

  return null;
}
