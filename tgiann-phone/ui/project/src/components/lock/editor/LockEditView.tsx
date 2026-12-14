import { useState } from "react";
import { motion } from "motion/react";
import { faImage } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { FaIcon } from "@/components/ui/FaIcon";
import type { LockScreenConfig } from "@/lib/lockScreen";
import LockPreview from "@/components/lock/editor/LockPreview";
import ClockFrame from "@/components/lock/editor/ClockFrame";
import FontColorSheet from "@/components/lock/editor/FontColorSheet";
import WallpaperSheet from "@/components/lock/editor/WallpaperSheet";
import { EditorIconButton, EditorTopBar } from "@/components/lock/editor/EditorChrome";
import { DateFrame, WidgetRowFrame } from "@/components/lock/editor/WidgetFrames";
import AddWidgetSheet from "@/components/lock/editor/AddWidgetSheet";
import InlineWidgetSheet from "@/components/lock/editor/InlineWidgetSheet";
import { readSlots, slotKey, type PlacedWidget } from "@/lib/lockWidgets";

/** Lock screen customizing: the lock screen 1:1 with framed parts (the date line picks the inline widget,
 *  the clock opens Font & Color, the row under it adds and removes widgets), wallpaper at the bottom left; X drops
 *  the draft, the check saves it. */
export default function LockEditView({ draft, onChange, onCancel, onDone }: { draft: LockScreenConfig; onChange: (lock: LockScreenConfig) => void; onCancel: () => void; onDone: () => void }) {
  const lang = useLang();
  const anim = useAnim();
  const [sheet, setSheet] = useState<"clock" | "wallpaper" | "widgets" | "inline" | null>(null);
  const placed = readSlots(draft.widgets.slots);
  const setPlaced = (next: PlacedWidget[]) => onChange({ ...draft, widgets: { ...draft.widgets, slots: next.map(slotKey) } });

  return (
    <div className="absolute inset-0 overflow-hidden">
      <LockPreview lock={draft} quick={false} />
      <DateFrame lock={draft} active={sheet === "inline"} onOpen={() => setSheet("inline")} />
      <ClockFrame clock={draft.clock} active={sheet === "clock"} onOpen={() => setSheet("clock")} />
      <WidgetRowFrame lock={draft} active={sheet === "widgets"} onOpen={() => setSheet("widgets")} onRemove={(index) => setPlaced(placed.filter((_, i) => i !== index))} />

      <motion.div className="absolute inset-0 pointer-events-none" initial={false} animate={{ opacity: sheet ? 0 : 1 }} transition={anim.homeCustomize.reveal}>
        <div className={sheet ? "" : "pointer-events-auto"}>
          <EditorTopBar onCancel={onCancel} onDone={onDone} />
          <div className="absolute top-[calc(var(--u)*760)] left-[calc(var(--u)*16)]">
            <EditorIconButton label={lang("UI_LOCKEDIT_WALLPAPER")} onPress={() => setSheet("wallpaper")}>
              <FaIcon icon={faImage} className="size-[calc(var(--u)*17)]" />
            </EditorIconButton>
          </div>
        </div>
      </motion.div>

      <AddWidgetSheet open={sheet === "widgets"} placed={placed} onAdd={(widget) => setPlaced([...placed, widget])} onClose={() => setSheet(null)} />
      <InlineWidgetSheet open={sheet === "inline"} value={draft.widgets.inline} onPick={(inline) => onChange({ ...draft, widgets: { ...draft.widgets, inline } })} onClose={() => setSheet(null)} />
      <FontColorSheet open={sheet === "clock"} clock={draft.clock} onChange={(clock) => onChange({ ...draft, clock })} onClose={() => setSheet(null)} />
      <WallpaperSheet
        open={sheet === "wallpaper"}
        title={lang("UI_LOCKEDIT_WALLPAPER")}
        value={draft.wallpaper}
        onPick={(wallpaper) => {
          onChange({ ...draft, wallpaper });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
    </div>
  );
}
