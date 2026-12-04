import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setWidgetGallery } from "@/store/phoneSlice";
import { addWidget } from "@/store/settingsSlice";
import { WIDGETS, type WidgetSize } from "@/lib/widgets";
import { selectLaunchableSet } from "@/store/appsSelectors";
import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import { useSyncHomeLayout } from "@/components/home/useSyncHomeLayout";
import WidgetGalleryRow from "@/components/home/widgetGallery/WidgetGalleryRow";
import { useGalleryTheme } from "@/components/home/widgetGallery/galleryTheme";

const WIDGET_IDS = Object.keys(WIDGETS);

/** Edit mode > Edit > Add Widget: every widget with a live preview and a size picker. */
export default function WidgetGallerySheet() {
  const dispatch = useAppDispatch();
  const t = useLang();
  const theme = useGalleryTheme();
  const sync = useSyncHomeLayout();
  const open = useAppSelector((s) => s.phone.widgetGalleryOpen);
  const page = useAppSelector((s) => s.phone.homePage);
  const launchable = useAppSelector(selectLaunchableSet);
  const items = WIDGET_IDS.filter((id) => { const app = WIDGETS[id].app; return app === undefined || launchable.has(app); });
  const close = () => dispatch(setWidgetGallery(false));

  const add = (id: string, size: WidgetSize) => {
    dispatch(addWidget({ id, size, page }));
    sync();
    close();
  };

  return (
    <Sheet open={open} onClose={close} title={t("UI_WIDGET_GALLERY_TITLE")} height={720} background={theme.sheet} zClass="z-40">
      <VirtualList
        items={items}
        estimateSize={440}
        gap={12}
        paddingStart={4}
        paddingEnd={28}
        getItemKey={(id) => id}
        className="absolute inset-x-0 top-[calc(var(--u)*60)] bottom-0"
        renderItem={(id) => <WidgetGalleryRow id={id} theme={theme} onAdd={add} />}
      />
    </Sheet>
  );
}
