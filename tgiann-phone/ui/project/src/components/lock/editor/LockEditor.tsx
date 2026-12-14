import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { addLockScreen, setActiveLockScreen, updateLockScreen } from "@/store/settingsSlice";
import { closeLockEditor } from "@/store/phoneSlice";
import { pushSettings } from "@/components/apps/settings/useSyncSettings";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";
import { activeLockOf, newLockScreen, type LockScreenConfig } from "@/lib/lockScreen";
import LockGallery from "@/components/lock/editor/LockGallery";
import CustomizeChooser from "@/components/lock/editor/CustomizeChooser";
import LockEditView from "@/components/lock/editor/LockEditView";
import HomeEditView from "@/components/lock/editor/HomeEditView";
import WallpaperSheet from "@/components/lock/editor/WallpaperSheet";

type View = { kind: "gallery" } | { kind: "choose"; id: string } | { kind: "edit"; target: "lock" | "home"; draft: LockScreenConfig; isNew: boolean };

/** Lock screen editor over the screen: gallery of lock screens, Customize picks the lock or home
 *  screen, each edited on a draft; + starts from Add New Wallpaper and offers the home screen pairing on save. */
export default function LockEditor() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const anim = useAnim();
  const list = useAppSelector((s) => s.settings.lockScreens);
  const activeId = useAppSelector((s) => s.settings.lockScreenId);
  const start = useAppSelector((s) => s.phone.lockEditorStart);
  /** Opened from Settings on one screen: leaving it closes the editor instead of showing the gallery. */
  const [fromSettings] = useState(start !== null);
  const [view, setView] = useState<View>(() => {
    if (start && "id" in start) return { kind: "edit", target: start.target, draft: list.find((l) => l.id === start.id) ?? activeLockOf(list, activeId), isNew: false };
    return { kind: "gallery" };
  });
  const [adding, setAdding] = useState(start !== null && "add" in start);
  const [pairing, setPairing] = useState<LockScreenConfig | null>(null);
  const gallery = () => {
    if (fromSettings) dispatch(closeLockEditor());
    else setView({ kind: "gallery" });
  };

  useHomeEscape(() => {
    if (view.kind === "gallery" || fromSettings) dispatch(closeLockEditor());
    else gallery();
    return true;
  });

  const save = (lock: LockScreenConfig, isNew: boolean) => {
    if (isNew) dispatch(addLockScreen(lock));
    else {
      const { id, ...patch } = lock;
      dispatch(updateLockScreen({ id, patch }));
      dispatch(setActiveLockScreen(id));
    }
    pushSettings();
  };

  const done = () => {
    if (view.kind !== "edit") return;
    if (view.isNew && view.target === "lock") {
      setPairing(view.draft);
      return;
    }
    save(view.draft, view.isNew);
    gallery();
  };

  const chosen = view.kind === "choose" ? (list.find((l) => l.id === view.id) ?? activeLockOf(list, activeId)) : null;

  return (
    <div className="absolute inset-0 z-40 bg-black">
      <AnimatePresence initial={false}>
        <motion.div key={view.kind === "edit" ? `edit:${view.target}` : view.kind} className="absolute inset-0" {...anim.homeMenuDim}>
          {view.kind === "gallery" && <LockGallery onCustomize={(id) => setView({ kind: "choose", id })} onAdd={() => setAdding(true)} />}
          {chosen && <CustomizeChooser lock={chosen} onBack={gallery} onPick={(target) => setView({ kind: "edit", target, draft: chosen, isNew: false })} />}
          {view.kind === "edit" &&
            (view.target === "lock" ? (
              <LockEditView draft={view.draft} onChange={(draft) => setView({ ...view, draft })} onCancel={gallery} onDone={done} />
            ) : (
              <HomeEditView draft={view.draft} onChange={(draft) => setView({ ...view, draft })} onCancel={gallery} onDone={done} />
            ))}
        </motion.div>
      </AnimatePresence>

      <WallpaperSheet
        open={adding}
        title={lang("UI_LOCKEDIT_ADD_TITLE")}
        onPick={(wallpaper) => {
          setAdding(false);
          setView({ kind: "edit", target: "lock", draft: newLockScreen(wallpaper), isNew: true });
        }}
        onClose={() => {
          setAdding(false);
          if (fromSettings) dispatch(closeLockEditor());
        }}
      />

      <Dialog
        open={pairing !== null}
        title={lang("UI_LOCKEDIT_PAIR_TITLE")}
        vertical
        onClose={() => setPairing(null)}
        actions={[
          {
            label: lang("UI_LOCKEDIT_PAIR_SET"),
            bold: true,
            onPress: () => {
              if (pairing) save(pairing, true);
              setPairing(null);
              gallery();
            },
          },
          {
            label: lang("UI_LOCKEDIT_PAIR_HOME"),
            onPress: () => {
              if (pairing) {
                save(pairing, true);
                setView({ kind: "edit", target: "home", draft: pairing, isNew: false });
              }
              setPairing(null);
            },
          },
        ]}
      />
    </div>
  );
}
