import type { CSSProperties } from "react";
import { CardSim } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { formatPhoneNumber } from "@/lib/format";
import { listTheme, useSettingsTheme } from "@/components/apps/settings/theme";
import ListRow from "@/components/common/ListRow";
import { LIST_ROOMY } from "@/components/common/listTheme";
import EmptyState from "@/components/common/EmptyState";
import VirtualList from "@/components/VirtualList";
import { SETUP_ACCENT, Spinner } from "@/components/setup/SetupButton";
import type { SimItem } from "@/types/phone";

const RADIUS = "calc(var(--u) * 12)";
const METRICS = { ...LIST_ROOMY, row: { ...LIST_ROOMY.row, padX: 16 } };

interface SimListProps {
  sims: SimItem[] | null;
  busySlot: number | null;
  onInsert: (slot: number) => void;
}

/** Inventory SIM cards as one inset group; the whole row inserts. */
export default function SimList({ sims, busySlot, onInsert }: SimListProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const theme = { ...listTheme(t), hover: t.press };

  if (sims === null) {
    return (
      <div className="flex flex-1 items-start justify-center pt-[calc(var(--u)*24)]">
        <Spinner color={t.muted} track={t.divider} size={24} />
      </div>
    );
  }

  const renderSim = (sim: SimItem, i: number) => {
    const first = i === 0;
    const last = i === sims.length - 1;
    const busy = busySlot === sim.slot;
    return (
      <div
        className="overflow-hidden"
        style={{ background: t.card, borderTopLeftRadius: first ? RADIUS : 0, borderTopRightRadius: first ? RADIUS : 0, borderBottomLeftRadius: last ? RADIUS : 0, borderBottomRightRadius: last ? RADIUS : 0 }}
      >
        <ListRow
          theme={theme}
          metrics={METRICS}
          icon={CardSim}
          iconBg={sim.disabled ? "#8e8e93" : "#34c759"}
          iconColor="#ffffff"
          title={sim.number ? formatPhoneNumber(sim.number) : lang("UI_SIM_EMPTY_ITEM")}
          description={sim.number ? (sim.disabled ? lang("UI_SIM_DISABLED_ITEM") : undefined) : lang("UI_SIM_EMPTY_ITEM_DESC")}
          disabled={busySlot !== null && !busy}
          onPress={() => onInsert(sim.slot)}
          trailing={
            busy ? (
              <Spinner color={SETUP_ACCENT} track={t.divider} />
            ) : (
              <span
                className="flex h-[calc(var(--u)*30)] shrink-0 items-center rounded-full bg-[var(--pill-bg)] px-[calc(var(--u)*14)] text-[calc(var(--u)*14)] font-semibold text-[var(--pill-fg)]"
                style={{ "--pill-bg": "rgba(0,137,255,0.14)", "--pill-fg": SETUP_ACCENT } as CSSProperties}
              >
                {lang("UI_SIM_INSERT")}
              </span>
            )
          }
          divider={!last}
        />
      </div>
    );
  };

  return (
    <VirtualList
      items={sims}
      estimateSize={64}
      getItemKey={(sim) => sim.slot}
      renderItem={renderSim}
      className="min-h-0 flex-1"
      empty={<EmptyState icon={CardSim} size="md" theme={{ chip: t.card, text: t.text, muted: t.muted }} title={lang("UI_SIM_NO_ITEMS")} className="pt-[calc(var(--u)*12)]" />}
    />
  );
}
