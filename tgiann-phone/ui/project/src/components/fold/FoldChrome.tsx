import { useAppSelector } from "@/app/hooks";
import { selectActiveSplit, selectUnfolded, selectWindows } from "@/store/foldSelectors";
import { splitRects } from "@/lib/windows";
import PaneControl from "@/components/fold/PaneControl";
import PaneDivider from "@/components/fold/PaneDivider";
import SplitPicker from "@/components/fold/SplitPicker";
import Taskbar from "@/components/fold/Taskbar";

/** Everything the large screen adds around the app windows: window handles, the divider, the app picker, the taskbar. */
export default function FoldChrome() {
  const unfolded = useAppSelector(selectUnfolded);
  const switcherOpen = useAppSelector((s) => s.phone.appSwitcherOpen);
  const windows = useAppSelector(selectWindows);
  const split = useAppSelector(selectActiveSplit);
  if (!unfolded || switcherOpen) return null;

  return (
    <>
      {split && split.second === null && <SplitPicker rect={splitRects(split.axis, split.ratio)[1]} firstApp={split.first} />}
      {windows.map((win) => win.rect && <PaneControl key={win.appId} appId={win.appId} rect={win.rect} />)}
      {split && <PaneDivider split={split} />}
      <Taskbar />
    </>
  );
}
