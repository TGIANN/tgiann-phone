import { useEffect, useState, type ReactNode } from "react";
import { useAppSelector } from "@/app/hooks";
import VirtualList from "@/components/VirtualList";
import GlassButton from "@/components/GlassButton";
import BackChevron from "@/components/BackChevron";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { RiseIn } from "@/components/apps/health/GrowIn";

/** Rows mounted in this window after the page opens rise in; later ones (scrolling) just show. */
const ENTER_MS = 900;

export interface HealthRow {
  key: string;
  node: ReactNode;
}

/** Health page shell: the rows in a virtual list under the scroll edge, a large title row first, and a round back
 *  button on pushed pages. */
export default function HealthPage({ title, rows, onBack, trailing }: { title: string; rows: HealthRow[]; onBack?: () => void; trailing?: ReactNode }) {
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const edge = useScrollEdge();
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setEntering(false), ENTER_MS);
    return () => window.clearTimeout(id);
  }, []);
  const items: HealthRow[] = [
    {
      key: "title",
      node: (
        <h1
          className={onBack ? "px-[calc(var(--u)*4)] text-[calc(var(--u)*28)] leading-[calc(var(--u)*34)] font-bold tracking-[calc(var(--u)*-0.3)]" : "px-[calc(var(--u)*4)] text-[calc(var(--u)*34)] leading-[calc(var(--u)*41)] font-bold tracking-[calc(var(--u)*-0.4)]"}
          style={{ color: t.text }}
        >
          {title}
        </h1>
      ),
    },
    ...rows,
  ];

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <VirtualList
        items={items}
        estimateSize={120}
        gap={14}
        paddingStart={onBack ? 122 : 64}
        paddingEnd={onBack ? 40 : 120}
        getItemKey={(row) => row.key}
        onScroll={edge.onScroll}
        renderItem={(row, index) => (
          <RiseIn index={index} live={entering}>
            {row.node}
          </RiseIn>
        )}
        className="absolute inset-0 px-[calc(var(--u)*16)]"
      />
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} title={title} />
      {(onBack || trailing) && (
        <div className="pointer-events-none absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*54)] z-20 flex items-center justify-between">
          <span className="pointer-events-auto">
            {onBack && (
              <GlassButton variant={dark ? "glass" : "white"} onPress={onBack}>
                <BackChevron />
              </GlassButton>
            )}
          </span>
          <span className="pointer-events-auto">{trailing}</span>
        </div>
      )}
    </div>
  );
}
