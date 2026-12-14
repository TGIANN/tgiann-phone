import { useState } from "react";
import { faExpand, faTableColumns, faTableList, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { u } from "@/components/pulseGeometry";
import { closePane, maximizePane, openSplitPicker } from "@/store/phoneSlice";
import { selectActiveSplit } from "@/store/foldSelectors";
import { WORK_AREA, type PaneRect } from "@/lib/windows";
import WindowMenu, { type WindowMenuItem } from "@/components/fold/WindowMenu";

const HANDLE_W = 72;
const PULSE_HALF_W = 100;

/** Handle position: the middle of the window, moved aside when the middle sits under the pulse. */
function handleCenter(rect: PaneRect) {
  const center = rect.x + rect.w / 2;
  return rect.y === 0 && Math.abs(center - WORK_AREA.w / 2) < PULSE_HALF_W ? rect.x + rect.w * 0.28 : center;
}

/** Three dots at the top of a window: split it, give it the whole screen, close it. */
export default function PaneControl({ appId, rect }: { appId: string; rect: PaneRect }) {
  const dispatch = useAppDispatch();
  const t = useLang();
  const [open, setOpen] = useState(false);
  const inSplit = useAppSelector(selectActiveSplit) !== null;
  const focused = useAppSelector((s) => s.phone.activeApp === appId);
  const center = handleCenter(rect);

  const items: WindowMenuItem[] = inSplit
    ? [
        { icon: faExpand, label: t("UI_WINDOW_FULLSCREEN"), run: () => dispatch(maximizePane(appId)) },
        { icon: faXmark, label: t("UI_WINDOW_CLOSE"), run: () => dispatch(closePane(appId)) },
      ]
    : [
        { icon: faTableColumns, label: t("UI_WINDOW_SPLIT_ROW"), run: () => dispatch(openSplitPicker("row")) },
        { icon: faTableList, label: t("UI_WINDOW_SPLIT_COLUMN"), run: () => dispatch(openSplitPicker("column")) },
        { icon: faXmark, label: t("UI_WINDOW_CLOSE"), run: () => dispatch(closePane(appId)) },
      ];

  return (
    <>
      <button
        type="button"
        aria-label={t("UI_WINDOW_MENU")}
        onClick={() => setOpen((value) => !value)}
        className="group absolute z-[12] flex cursor-pointer items-start justify-center"
        style={{ left: u(center - HANDLE_W / 2), top: u(rect.y + 4), width: u(HANDLE_W), height: u(24) }}
      >
        <span className="flex h-[calc(var(--u)*16)] items-center gap-[calc(var(--u)*5)] rounded-full bg-[rgba(0,0,0,0.45)] px-[calc(var(--u)*10)] transition-colors duration-150 group-hover:bg-[rgba(0,0,0,0.7)]">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-[calc(var(--u)*5)] rounded-full" style={{ background: focused ? "#fff" : "#8e8e93" }} />
          ))}
        </span>
      </button>
      {open && <WindowMenu items={items} x={center} y={rect.y + 32} onClose={() => setOpen(false)} />}
    </>
  );
}
