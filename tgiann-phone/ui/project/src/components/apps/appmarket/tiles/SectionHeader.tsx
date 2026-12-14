import { EllipsisVertical } from "lucide-react";
import IconButton from "@/components/common/IconButton";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";

interface SectionHeaderProps {
  title: string;
  t: StoreTheme;
  /** "See all" text link. */
  seeAll?: { label: string; onPress: () => void };
  /** Vertical dots with a tooltip (Figma "Suggested for you"). */
  more?: { label: string; onPress: () => void };
}

export default function SectionHeader({ title, t, seeAll, more }: SectionHeaderProps) {
  return (
    <div className="flex h-[calc(var(--u)*24)] items-center justify-between">
      <p className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
        {title}
      </p>
      {seeAll && (
        <button type="button" onClick={seeAll.onPress} className="cursor-pointer text-[calc(var(--u)*12)] leading-[calc(var(--u)*22)] transition duration-150 hover:opacity-70 active:opacity-50" style={{ color: t.text }}>
          {seeAll.label}
        </button>
      )}
      {more && (
        <IconButton label={more.label} size={32} onClick={more.onPress} className="-mr-[calc(var(--u)*4)]" style={{ color: t.text }}>
          <EllipsisVertical className="size-[calc(var(--u)*24)]" strokeWidth={2} />
        </IconButton>
      )}
    </div>
  );
}
