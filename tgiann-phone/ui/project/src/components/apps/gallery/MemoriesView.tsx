import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import type { GalleryItem } from "@/store/gallerySlice";
import MediaGrid, { type TileHandlers } from "@/components/apps/gallery/MediaGrid";

const DAY = 86_400_000;

interface MemoriesViewProps {
  items: GalleryItem[];
  handlers: TileHandlers;
}

/** Memories tab: media grouped by age (today / this week / this month / older). */
export default function MemoriesView({ items, handlers }: MemoriesViewProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const [now] = useState(() => Date.now());

  const groups: { key: string; label: string; items: GalleryItem[] }[] = [
    { key: "today", label: lang("UI_GAL_MEM_TODAY"), items: [] },
    { key: "week", label: lang("UI_GAL_MEM_WEEK"), items: [] },
    { key: "month", label: lang("UI_GAL_MEM_MONTH"), items: [] },
    { key: "older", label: lang("UI_GAL_MEM_OLDER"), items: [] },
  ];
  for (const item of items) {
    const age = now - item.createdAt;
    const group = age < DAY ? groups[0] : age < 7 * DAY ? groups[1] : age < 30 * DAY ? groups[2] : groups[3];
    group.items.push(item);
  }

  return (
    <div className="flex flex-col gap-[calc(var(--u)*20)]">
      {groups
        .filter((group) => group.items.length)
        .map((group) => (
          <div key={group.key}>
            <p className="mb-[calc(var(--u)*10)] text-[calc(var(--u)*15)] font-semibold" style={{ color: t.text }}>
              {group.label}
            </p>
            <MediaGrid items={group.items} handlers={handlers} />
          </div>
        ))}
    </div>
  );
}
