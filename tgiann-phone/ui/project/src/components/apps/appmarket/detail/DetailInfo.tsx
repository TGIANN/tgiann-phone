import type { ReactNode } from "react";
import { SquareArrowDown } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { formatCount } from "@/lib/format";
import { useAppStats, useSizeText } from "@/components/apps/appmarket/appMarketData";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import { RatingBadge } from "@/components/apps/appmarket/tiles/Stars";
import type { PhoneAppEntry } from "@/types/apps";

function Cell({ top, label, t }: { top: ReactNode; label: string; t: StoreTheme }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-[calc(var(--u)*4)]">
      <span className="flex h-[calc(var(--u)*24)] items-center">{top}</span>
      <span className="max-w-full truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
        {label}
      </span>
    </div>
  );
}

const Divider = ({ t }: { t: StoreTheme }) => <span className="h-[calc(var(--u)*24)] w-px shrink-0" style={{ background: t.border }} />;

/** Rating, age rating (only when the app declares one) and size, split by hairlines (Figma 249:20545). */
export default function DetailInfo({ app, t }: { app: PhoneAppEntry; t: StoreTheme }) {
  const lang = useLang();
  const stats = useAppStats(app.id);
  const size = useSizeText()(app.size);
  const cells: ReactNode[] = [
    <Cell key="rating" t={t} top={<RatingBadge rating={stats.rating} text={t.text} muted={t.text} />} label={lang("UI_APPMARKET_REVIEW_COUNT", formatCount(stats.ratingCount))} />,
  ];
  if (app.ageRating) {
    cells.push(
      <Cell
        key="age"
        t={t}
        top={
          <span className="flex size-[calc(var(--u)*20)] items-center justify-center rounded-full border-[calc(var(--u)*1.5)] text-[calc(var(--u)*8)] leading-none font-semibold" style={{ borderColor: t.text, color: t.text }}>
            {app.ageRating}+
          </span>
        }
        label={lang("UI_APPMARKET_AGE", app.ageRating)}
      />
    );
  }
  if (size) cells.push(<Cell key="size" t={t} top={<SquareArrowDown className="size-[calc(var(--u)*22)]" strokeWidth={1.6} style={{ color: t.text }} />} label={size} />);

  return (
    <div className="flex items-center justify-between">
      {cells.map((cell, i) => (
        <span key={i} className="contents">
          {i > 0 && <Divider t={t} />}
          {cell}
        </span>
      ))}
    </div>
  );
}
