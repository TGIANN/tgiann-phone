import { getWidgetMeta, type WidgetSize } from "@/lib/widgets";
import { PREVIEW_BOX, WIDGET_RADIUS, WIDGET_RECTS } from "@/components/home/widgetGallery/previewGeometry";

/** The real widget at its real size, scaled down to fit the gallery stage. */
export default function WidgetPreview({ id, size }: { id: string; size: WidgetSize }) {
  "use no memo";
  const meta = getWidgetMeta(id);
  if (!meta) return null;
  const Widget = meta.component;
  const { w, h } = WIDGET_RECTS[size];
  const scale = Math.min(1, PREVIEW_BOX.w / w, PREVIEW_BOX.h / h);

  return (
    <div
      className="relative shrink-0 overflow-hidden shadow-[0_calc(var(--u)*6)_calc(var(--u)*18)_rgba(0,0,0,0.22)]"
      style={{ width: `calc(var(--u) * ${w * scale})`, height: `calc(var(--u) * ${h * scale})`, borderRadius: `calc(var(--u) * ${WIDGET_RADIUS * scale})` }}
    >
      <div
        className="pointer-events-none absolute top-0 left-0 overflow-hidden"
        style={{ width: `calc(var(--u) * ${w})`, height: `calc(var(--u) * ${h})`, borderRadius: `calc(var(--u) * ${WIDGET_RADIUS})`, transform: `scale(${scale})`, transformOrigin: "0 0" }}
      >
        <Widget size={size} editing />
      </div>
    </div>
  );
}
