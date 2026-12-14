import { useState } from "react";
import { Check } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { getWidgetMeta, type WidgetSize } from "@/lib/widgets";
import Segmented from "@/components/common/Segmented";
import WidgetPreview from "@/components/home/widgetGallery/WidgetPreview";
import { PREVIEW_BOX } from "@/components/home/widgetGallery/previewGeometry";
import type { GalleryTheme } from "@/components/home/widgetGallery/galleryTheme";

const SIZE_KEYS: Record<WidgetSize, string> = {
  small: "UI_WIDGET_SIZE_SMALL",
  medium: "UI_WIDGET_SIZE_MEDIUM",
  large: "UI_WIDGET_SIZE_LARGE",
};

interface WidgetGalleryRowProps {
  id: string;
  theme: GalleryTheme;
  onAdd: (id: string, size: WidgetSize) => void;
}

/** One widget: name, description, live preview, size picker and the add button. */
export default function WidgetGalleryRow({ id, theme, onAdd }: WidgetGalleryRowProps) {
  "use no memo";
  const t = useLang();
  const meta = getWidgetMeta(id);
  const placed = useAppSelector((s) => (s.settings.hiddenWidgets.includes(id) ? undefined : s.settings.homeLayout.find((item) => item.type === "widget" && item.id === id)));
  const placedSize = placed && "size" in placed ? (placed.size as WidgetSize | undefined) : undefined;
  const [picked, setPicked] = useState<WidgetSize | null>(null);
  if (!meta) return null;
  const size = picked ?? (placedSize && meta.sizes.includes(placedSize) ? placedSize : meta.sizes[0]);
  const onHome = placed !== undefined;

  return (
    <div className="mx-[calc(var(--u)*16)] flex flex-col items-center rounded-[calc(var(--u)*24)] p-[calc(var(--u)*16)]" style={{ background: theme.card }}>
      <p className="text-[calc(var(--u)*20)] leading-[calc(var(--u)*26)] font-bold" style={{ color: theme.text }}>
        {t(meta.label)}
      </p>
      <p className="mt-[calc(var(--u)*4)] text-center text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: theme.muted }}>
        {t(`${meta.label}_DESC`)}
      </p>
      <div className="my-[calc(var(--u)*16)] flex items-center justify-center" style={{ height: `calc(var(--u) * ${PREVIEW_BOX.h})` }}>
        <WidgetPreview id={id} size={size} />
      </div>
      {meta.sizes.length > 1 ? (
        <Segmented
          value={size}
          options={meta.sizes.map((value) => ({ value, label: t(SIZE_KEYS[value]) }))}
          onChange={setPicked}
          theme={theme.segmented}
          size="sm"
          className="w-full"
        />
      ) : (
        <p className="flex h-[calc(var(--u)*34)] items-center text-[calc(var(--u)*13)] font-semibold" style={{ color: theme.muted }}>
          {t(SIZE_KEYS[size])}
        </p>
      )}
      {onHome && (
        <p className="mt-[calc(var(--u)*12)] flex items-center gap-[calc(var(--u)*4)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*16)] font-medium" style={{ color: theme.muted }}>
          <Check className="size-[calc(var(--u)*14)]" strokeWidth={2.6} />
          {t("UI_WIDGET_ON_HOME")}
        </p>
      )}
      <button
        type="button"
        onClick={() => onAdd(id, size)}
        className="mt-[calc(var(--u)*12)] flex h-[calc(var(--u)*46)] w-full cursor-pointer items-center justify-center rounded-full text-[calc(var(--u)*16)] font-semibold text-white transition-[transform,filter,translate,scale,rotate] duration-150 hover:brightness-110 active:scale-97"
        style={{ background: theme.accent }}
      >
        {t(onHome ? "UI_WIDGET_MOVE_HERE" : "UI_WIDGET_ADD")}
      </button>
    </div>
  );
}
