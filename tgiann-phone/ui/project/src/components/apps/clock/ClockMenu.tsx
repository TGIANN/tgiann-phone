import { useState } from "react";
import { BellRing, Check, EllipsisVertical, PencilLine, Plus, Power, PowerOff, RotateCcw } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import GlassDropdown, { type GlassDropdownItem } from "@/components/GlassDropdown";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { getClock, openClockSheet, setClock, useClockStore } from "@/components/apps/clock/clockStore";
import { resetStopwatch, setAllAlarms } from "@/components/apps/clock/clockActions";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

const GLYPH = "size-[calc(var(--u)*16)]";

/** Top-right ⋮ menu with the current tab's actions; while a list is in edit mode it turns into Done. */
export default function ClockMenu({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const tab = useClockStore((s) => s.tab);
  const editing = useClockStore((s) => s.editing);
  const counts = useClockStore((s) => `${s.alarms.length}|${s.alarms.some((a) => a.enabled) ? 1 : 0}|${s.cities.length}|${s.presets.length}|${s.stopwatch ? 1 : 0}|${s.timer ? 1 : 0}`);
  const [alarms, anyOn, cities, presets, stopwatch, timer] = counts.split("|").map(Number);

  useHomeEscape(() => {
    if (!open) return false;
    setOpen(false);
    return true;
  });

  const items: GlassDropdownItem[] = [];
  const add = (key: string, label: string, icon: typeof Plus, danger?: boolean) => items.push({ key, label: lang(label), icon: <Icon icon={icon} />, danger });
  if (tab === "alarm") {
    add("addAlarm", "UI_CLOCK_MENU_ADD_ALARM", Plus);
    if (alarms > 0) add("edit", "UI_CLOCK_MENU_EDIT", PencilLine);
    if (alarms > 0) add(anyOn ? "allOff" : "allOn", anyOn ? "UI_CLOCK_MENU_ALL_OFF" : "UI_CLOCK_MENU_ALL_ON", anyOn ? PowerOff : Power);
  } else if (tab === "world") {
    add("addCity", "UI_CLOCK_MENU_ADD_CITY", Plus);
    if (cities > 0) add("edit", "UI_CLOCK_MENU_EDIT", PencilLine);
  } else if (tab === "stopwatch") {
    if (stopwatch) add("reset", "UI_CLOCK_MENU_RESET", RotateCcw, true);
  } else {
    add("addPreset", "UI_CLOCK_MENU_ADD_TIMER", Plus);
    if (presets > 0 && !timer) add("edit", "UI_CLOCK_MENU_EDIT", PencilLine);
    add("timerSound", "UI_CLOCK_MENU_TIMER_SOUND", BellRing);
  }

  const onSelect = (key: string) => {
    if (key === "addAlarm") openClockSheet({ kind: "alarm", id: null });
    else if (key === "addCity") openClockSheet({ kind: "city" });
    else if (key === "addPreset") openClockSheet({ kind: "preset" });
    else if (key === "timerSound") openClockSheet({ kind: "timerSound" });
    else if (key === "edit") setClock({ editing: true });
    else if (key === "allOff" || key === "allOn") setAllAlarms(key === "allOn");
    else if (key === "reset") resetStopwatch();
  };

  const shadow = t.dark ? undefined : t.cardShadow;

  return (
    <>
      <div className="absolute top-[calc(var(--u)*60)] right-[calc(var(--u)*16)] z-20">
        {editing ? (
          <IconButton label={lang("UI_CLOCK_DONE")} size={44} bg={t.accent} color="#ffffff" onClick={() => setClock({ editing: false })}>
            <Check className="size-[calc(var(--u)*22)]" strokeWidth={2.4} />
          </IconButton>
        ) : (
          <IconButton label={lang("UI_CLOCK_MORE")} size={44} bg={t.control} color={t.text} disabled={items.length === 0} onClick={() => setOpen(true)} aria-expanded={open} style={{ boxShadow: shadow }}>
            <EllipsisVertical className="size-[calc(var(--u)*22)]" strokeWidth={2.2} />
          </IconButton>
        )}
      </div>
      <GlassDropdown
        open={open && !getClock().editing}
        onClose={() => setOpen(false)}
        items={items}
        onSelect={onSelect}
        variant={t.dark ? "glass" : "white"}
        origin="top right"
        className="top-[calc(var(--u)*110)] right-[calc(var(--u)*16)] w-[calc(var(--u)*210)]"
      />
    </>
  );
}

function Icon({ icon: Glyph }: { icon: typeof Plus }) {
  return <Glyph className={GLYPH} strokeWidth={2} />;
}
