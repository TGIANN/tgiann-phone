import { useState } from "react";
import { motion, useTransform } from "motion/react";
import { faPlus, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { closeLockEditor } from "@/store/phoneSlice";
import { removeLockScreen, setActiveLockScreen } from "@/store/settingsSlice";
import { pushSettings } from "@/components/apps/settings/useSyncSettings";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import Dialog from "@/components/Dialog";
import Tooltip from "@/components/Tooltip";
import { MAX_LOCK_SCREENS } from "@/lib/lockScreen";
import LockPreview from "@/components/lock/editor/LockPreview";
import { EditorIconButton } from "@/components/lock/editor/EditorChrome";
import { EDITOR_CAPSULE } from "@/components/lock/editor/editorStyles";
import { GALLERY_LIFT, GALLERY_STEP, useGalleryDrag } from "@/components/lock/editor/useGalleryDrag";

const SCALE = 0.66;
const CARD_W = 390 * SCALE;
const CARD_H = 844 * SCALE;
const CARD_TOP = 104;
const CARD_LEFT = (390 - CARD_W) / 2;
const u = (n: number) => `calc(var(--u) * ${n})`;

/** lock screen gallery: the lock screens as cards side by side. Drag, the wheel or a side card pages; tapping
 *  the center card wears it; dragging it up (or a right click) shows its delete button; Customize and + below. */
export default function LockGallery({ onCustomize, onAdd }: { onCustomize: (id: string) => void; onAdd: () => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const list = useAppSelector((s) => s.settings.lockScreens);
  const activeId = useAppSelector((s) => s.settings.lockScreenId);
  const g = useGalleryDrag(list.length, Math.max(0, list.findIndex((l) => l.id === activeId)));
  const [confirm, setConfirm] = useState(false);
  const track = useTransform(g.x, (v) => `translateX(calc(var(--u) * ${v}))`);
  const lifted = useTransform(g.lift, (v) => `translateY(calc(var(--u) * ${v}))`);
  const trashOpacity = useTransform(g.lift, [0, -GALLERY_LIFT], [0, 1]);
  const current = list[g.index];

  const wear = () => {
    dispatch(setActiveLockScreen(current.id));
    pushSettings();
    dispatch(closeLockEditor());
  };

  const remove = () => {
    setConfirm(false);
    dispatch(removeLockScreen(current.id));
    pushSettings();
    g.goTo(g.index - 1);
  };

  return (
    <div className="absolute inset-0 touch-none select-none" {...g.handlers}>
      <p className="absolute inset-x-0 top-[calc(var(--u)*62)] text-center text-[calc(var(--u)*15)] leading-none font-semibold text-white">
        {lang(`UI_WALLPAPER_${current.wallpaper.id.toUpperCase()}`)}
      </p>

      {list.length > 1 && (
        <motion.div className="absolute left-1/2 ml-[calc(var(--u)*-26)]" style={{ top: u(CARD_TOP + CARD_H - GALLERY_LIFT / 2 - 26), opacity: trashOpacity }}>
          <Tooltip label={lang("UI_LOCKEDIT_DELETE")}>
            <button
              type="button"
              data-gallery-nodrag
              aria-label={lang("UI_LOCKEDIT_DELETE")}
              disabled={!g.lifted}
              onClick={() => setConfirm(true)}
              className="flex size-[calc(var(--u)*52)] cursor-pointer items-center justify-center rounded-full bg-[#ff453a] text-white transition-transform duration-150 hover:brightness-110 active:scale-92 disabled:pointer-events-none"
            >
              <FaIcon icon={faTrashCan} className="size-[calc(var(--u)*20)]" />
            </button>
          </Tooltip>
        </motion.div>
      )}

      <motion.div className="absolute inset-y-0 left-0 w-0" style={{ transform: track }}>
        {list.map((lock, i) => {
          const offset = i - g.index;
          if (Math.abs(offset) > 2) return null;
          return (
            <motion.button
              key={lock.id}
              type="button"
              data-gallery-card={i}
              aria-label={lang(offset === 0 ? "UI_LOCKEDIT_CHOOSE" : "UI_LOCKEDIT_SHOW")}
              onClick={() => {
                if (g.wasDrag()) return;
                if (offset !== 0) g.goTo(i);
                else if (g.lifted) g.setLift(false);
                else wear();
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                if (offset === 0 && list.length > 1) g.setLift(!g.lifted);
              }}
              className="absolute cursor-pointer overflow-hidden rounded-[calc(var(--u)*36)] shadow-[0_calc(var(--u)*10)_calc(var(--u)*40)_rgba(0,0,0,0.45)] transition-opacity duration-300"
              style={{ left: u(CARD_LEFT + i * GALLERY_STEP), top: u(CARD_TOP), width: u(CARD_W), height: u(CARD_H), opacity: offset === 0 ? 1 : 0.6, transform: offset === 0 ? lifted : undefined }}
            >
              <span className="pointer-events-none absolute top-0 left-0 origin-top-left" style={{ transform: `scale(${SCALE})` }}>
                <LockPreview lock={lock} />
              </span>
            </motion.button>
          );
        })}
      </motion.div>

      <div data-gallery-nodrag className="absolute inset-x-[calc(var(--u)*24)] bottom-[calc(var(--u)*46)] flex items-center justify-center">
        <button type="button" onClick={() => onCustomize(current.id)} className={EDITOR_CAPSULE}>
          {lang("UI_LOCKEDIT_CUSTOMIZE")}
        </button>
        <span className={`absolute right-0 ${list.length >= MAX_LOCK_SCREENS ? "pointer-events-none opacity-35" : ""}`}>
          <EditorIconButton label={lang("UI_LOCKEDIT_ADD")} onPress={onAdd} active>
            <FaIcon icon={faPlus} className="size-[calc(var(--u)*18)]" />
          </EditorIconButton>
        </span>
      </div>

      <div data-gallery-nodrag>
        <Dialog
        open={confirm}
        title={lang("UI_LOCKEDIT_DELETE_TITLE")}
        message={lang("UI_LOCKEDIT_DELETE_TEXT")}
        onClose={() => setConfirm(false)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setConfirm(false) },
          { label: lang("UI_LOCKEDIT_DELETE"), danger: true, onPress: remove },
        ]}
        />
      </div>
    </div>
  );
}
