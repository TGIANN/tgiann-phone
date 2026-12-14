import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import type { MapsTheme } from "@/components/apps/maps/mapsTheme";
import MapsSettingsSheet from "@/components/apps/maps/controls/MapsSettingsSheet";

/** Round sliders button next to the search bar (Figma 36:2067): opens the Maps settings sheet. */
export default function SettingsButton({ t }: { t: MapsTheme }) {
  const lang = useLang();
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton label={lang("UI_MAPS_SETTINGS")} size={44} onClick={() => setOpen(true)} style={{ background: t.panel, boxShadow: t.panelShadow, color: t.text }}>
        <SlidersHorizontal className="size-[calc(var(--u)*20)]" strokeWidth={1.8} />
      </IconButton>
      <MapsSettingsSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
