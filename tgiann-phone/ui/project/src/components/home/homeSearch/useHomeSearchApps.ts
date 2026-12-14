import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openApp, setLaunchOrigin, setHomeSearch } from "@/store/phoneSlice";
import { getAppMeta } from "@/lib/apps";
import { selectInstalledIds, selectLaunchableSet } from "@/store/appsSelectors";

const SUGGESTION_COUNT = 4;

/** Case and diacritic insensitive search key ("İ", "ı", "é" all fold). */
const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ı/g, "i");

export interface HomeSearchApp {
  id: string;
  label: string;
}

/** Every launchable app (hidden ones included; disabled, uninstalled and unregistered ones excluded), filtered by `query`. */
export function useHomeSearchApps(query: string) {
  "use no memo";
  const installed = useAppSelector(selectInstalledIds);
  const launchableSet = useAppSelector(selectLaunchableSet);
  const recent = useAppSelector((s) => s.phone.recentApps);

  const launchable = (id: string) => launchableSet.has(id);
  const all: HomeSearchApp[] = installed
    .map((id) => ({ id, label: getAppMeta(id).label }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const needle = fold(query.trim());
  const results = needle
    ? all
        .filter((app) => fold(app.label).includes(needle))
        .sort((a, b) => Number(!fold(a.label).startsWith(needle)) - Number(!fold(b.label).startsWith(needle)) || a.label.localeCompare(b.label))
    : all;

  const suggestions = recent
    .filter(launchable)
    .slice(0, SUGGESTION_COUNT)
    .map((id) => ({ id, label: getAppMeta(id).label }));

  return { results, suggestions, searching: needle.length > 0 };
}

/** Opens an app from HomeSearch the way the home grid does, zooming from the screen center. */
export function useHomeSearchLaunch() {
  const dispatch = useAppDispatch();
  return (appId: string) => {
    dispatch(setHomeSearch(false));
    dispatch(setLaunchOrigin(null));
    dispatch(openApp(appId));
    fetchNui("appOpened", { app: appId }).catch(() => {});
  };
}
