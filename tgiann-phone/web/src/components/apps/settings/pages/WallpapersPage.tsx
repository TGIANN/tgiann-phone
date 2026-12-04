import { useState } from "react";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { setActiveLockScreen } from "@/store/settingsSlice";
import { requestLockEditor } from "@/store/phoneSlice";
import { MAX_LOCK_SCREENS, type LockScreenConfig } from "@/lib/lockScreen";
import { FaIcon } from "@/components/ui/FaIcon";
import SnapCarousel from "@/components/common/SnapCarousel";
import LockPreview from "@/components/lock/editor/LockPreview";
import HomePreview from "@/components/lock/editor/HomePreview";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";

const ACCENT = "#0089ff";
const PREVIEW_W = 150;
const SCALE = PREVIEW_W / 390;

function Preview({ lock, target, label, onCustomize }: { lock: LockScreenConfig; target: "lock" | "home"; label: string; onCustomize: () => void }) {
  const t = useSettingsTheme();
  return (
    <div className="flex flex-col items-center gap-[calc(var(--u)*12)]">
      <button
        type="button"
        aria-label={label}
        onClick={onCustomize}
        className="relative cursor-pointer overflow-hidden rounded-[calc(var(--u)*22)] shadow-[0_calc(var(--u)*4)_calc(var(--u)*16)_rgba(0,0,0,0.18)] transition duration-150 hover:brightness-105 active:scale-97"
        style={{ width: `calc(var(--u) * ${PREVIEW_W})`, height: `calc(var(--u) * ${844 * SCALE})` }}
      >
        <span className="pointer-events-none absolute top-0 left-0 origin-top-left" style={{ transform: `scale(${SCALE})` }}>
          {target === "lock" ? <LockPreview lock={lock} /> : <HomePreview lock={lock} />}
        </span>
      </button>
      <button
        type="button"
        onClick={onCustomize}
        className="h-[calc(var(--u)*34)] cursor-pointer rounded-full px-[calc(var(--u)*18)] text-[calc(var(--u)*14)] font-semibold transition duration-150 hover:opacity-80 active:scale-96"
        style={{ background: t.card, color: ACCENT }}
      >
        {label}
      </button>
    </div>
  );
}

/** Wallpaper settings: the saved lock and home screen pairs side by side, swiped left and right; each
 *  half is customized on its own, another pair can be worn, and a new one added. */
export default function WallpapersPage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const sync = useSyncSettings();
  const list = useAppSelector((s) => s.settings.lockScreens);
  const activeId = useAppSelector((s) => s.settings.lockScreenId);
  const [index, setIndex] = useState(() => Math.max(0, list.findIndex((l) => l.id === activeId)));
  const at = Math.min(index, list.length - 1);
  const current = list[at];

  return (
    <div className="flex flex-col items-center gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <div className="flex h-[calc(var(--u)*34)] items-center">
        {current.id === activeId ? (
          <span className="text-[calc(var(--u)*13)] font-semibold tracking-[0.06em] uppercase" style={{ color: t.muted }}>
            {lang("UI_LOCKEDIT_CURRENT")}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => {
              dispatch(setActiveLockScreen(current.id));
              sync();
            }}
            className="h-[calc(var(--u)*34)] cursor-pointer rounded-full px-[calc(var(--u)*18)] text-[calc(var(--u)*14)] font-semibold text-white transition duration-150 hover:opacity-90 active:scale-96"
            style={{ background: ACCENT }}
          >
            {lang("UI_LOCKEDIT_USE")}
          </button>
        )}
      </div>
      <div className="w-full">
        <SnapCarousel
          items={list}
          getKey={(lock) => lock.id}
          slideClassName="w-[calc(var(--u)*340)]"
          label={lang("UI_LOCKEDIT_OPEN")}
          initialIndex={at}
          onIndexChange={setIndex}
          renderItem={(lock) => (
            <div className="flex justify-center gap-[calc(var(--u)*14)]">
              <Preview lock={lock} target="lock" label={lang("UI_LOCKEDIT_LOCK")} onCustomize={() => dispatch(requestLockEditor({ id: lock.id, target: "lock" }))} />
              <Preview lock={lock} target="home" label={lang("UI_LOCKEDIT_HOME")} onCustomize={() => dispatch(requestLockEditor({ id: lock.id, target: "home" }))} />
            </div>
          )}
        />
      </div>
      {list.length > 1 && (
        <div className="flex gap-[calc(var(--u)*7)]">
          {list.map((lock, i) => (
            <span key={lock.id} className="size-[calc(var(--u)*7)] rounded-full transition-colors duration-200" style={{ background: i === at ? t.text : t.divider }} />
          ))}
        </div>
      )}
      <button
        type="button"
        disabled={list.length >= MAX_LOCK_SCREENS}
        onClick={() => dispatch(requestLockEditor({ add: true }))}
        className="flex h-[calc(var(--u)*50)] w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*14)] text-[calc(var(--u)*16)] font-semibold transition duration-150 hover:opacity-85 active:scale-98 disabled:cursor-default disabled:opacity-40"
        style={{ background: t.card, color: ACCENT }}
      >
        <FaIcon icon={faPlus} className="size-[calc(var(--u)*15)]" />
        {lang("UI_LOCKEDIT_ADD_TITLE")}
      </button>
    </div>
  );
}
