import { useAppSelector } from "@/app/hooks";
import ListRow from "@/components/common/ListRow";
import { LIST_INSET, type ListMetrics, type ListTheme } from "@/components/common/listTheme";
import { Switch } from "@/components/apps/settings/parts";
import type { GalleryTheme } from "@/components/home/widgetGallery/galleryTheme";

interface LabelsRowProps {
  on: boolean;
  label: string;
  theme: GalleryTheme;
  /** Row height in u. */
  height: number;
  onChange: (on: boolean) => void;
}

/** "Show app names" switch row in the Customize sheet. */
export default function LabelsRow({ on, label, theme, height, onChange }: LabelsRowProps) {
  const light = useAppSelector((s) => s.settings.theme) === "light";
  const listTheme: ListTheme = {
    card: theme.segmented.track,
    text: theme.text,
    muted: theme.muted,
    divider: "transparent",
    hover: light ? "rgba(17,17,17,0.04)" : "rgba(255,255,255,0.05)",
    danger: "#ff453a",
  };
  const metrics: ListMetrics = { ...LIST_INSET, row: { ...LIST_INSET.row, padX: 16, height, fixed: true, padY: 0 } };
  return (
    <div className="overflow-hidden rounded-[calc(var(--u)*20)]" style={{ background: theme.segmented.track, height: `calc(var(--u) * ${height})` }}>
      <ListRow theme={listTheme} metrics={metrics} title={label} toggle={{ on, onChange }} trailing={<Switch on={on} />} />
    </div>
  );
}
