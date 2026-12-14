import { listTheme, useSettingsTheme } from "@/components/apps/settings/theme";
import { InsetCard } from "@/components/common/InsetGroup";
import { LIST_ROOMY } from "@/components/common/listTheme";

interface NumberCardProps {
  caption: string;
  number: string;
  /** Status line with a coloured dot (network state). */
  status?: { label: string; color: string };
}

/** The phone number, large, in one inset card. */
export default function NumberCard({ caption, number, status }: NumberCardProps) {
  const t = useSettingsTheme();
  return (
    <InsetCard theme={listTheme(t)} metrics={LIST_ROOMY} className="flex flex-col items-center gap-[calc(var(--u)*8)] py-[calc(var(--u)*24)]">
      <span className="text-[calc(var(--u)*13)] leading-none font-medium" style={{ color: t.muted }}>
        {caption}
      </span>
      <span className="text-[calc(var(--u)*30)] leading-[calc(var(--u)*36)] font-semibold tabular-nums tracking-[calc(var(--u)*0.3)]" style={{ color: t.text }}>
        {number}
      </span>
      {status && (
        <span className="flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*13)] leading-none font-medium" style={{ color: t.muted }}>
          <span className="size-[calc(var(--u)*7)] rounded-full" style={{ background: status.color }} />
          {status.label}
        </span>
      )}
    </InsetCard>
  );
}
