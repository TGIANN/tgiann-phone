import { useContext, useEffect } from "react";
import { getCustomApp } from "@/lib/apps";
import { useIsAppPreview } from "@/lib/appPreview";
import { useLaunchHold } from "@/components/launchHold";
import { LaunchWindowContext } from "@/components/customApp/launchWindowContext";
import {
  clearSlot,
  setSlot,
  useHostState,
} from "@/components/customApp/hostStore";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";

/**
 * Window content of a custom app. The iframe itself lives in CustomAppFrames (it must never be
 * re-parented, that reloads it); this screen hands it the window's motion and holds the
 * launch splash until the app's componentsLoaded. Switcher previews get a static card.
 */
export default function CustomAppScreen({ appId }: { appId: string }) {
  const preview = useIsAppPreview();
  const win = useContext(LaunchWindowContext);
  const loaded = useHostState((s) => s.loaded[appId] === true);
  useLaunchHold(!preview && win !== null && !loaded);

  useEffect(() => {
    if (preview || !win) return;
    setSlot(appId, win);
  }, [preview, win, appId]);

  const motion = win?.motion;
  useEffect(() => {
    if (preview || !motion) return;
    return () => clearSlot(appId, motion);
  }, [preview, motion, appId]);

  if (!preview) return null;
  const label = getCustomApp(appId)?.label ?? appId;
  return (
    <div className="flex size-full flex-col items-center justify-center gap-[calc(var(--u)*14)] bg-[#161513]">
      <AppTileVisual appId={appId} className="size-[calc(var(--u)*72)]" />
      <span className="max-w-[80%] truncate text-[calc(var(--u)*17)] font-semibold text-white">
        {label}
      </span>
    </div>
  );
}
