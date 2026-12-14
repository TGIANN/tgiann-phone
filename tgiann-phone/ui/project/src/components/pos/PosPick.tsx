import { useCallback, useEffect, useState } from "react";
import { RotateCw, UserRound } from "lucide-react";
import { fetchNui } from "@/lib/nui";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatBankMoney } from "@/lib/bankFormat";
import { cn } from "@/lib/utils";
import { MOCK_BILLING_NEARBY } from "@/dev/mockNui";
import VirtualList from "@/components/VirtualList";
import { POS } from "@/components/pos/device/tuning";
import type { BillingNearbyPlayer } from "@/types/billing";

/** Terminal screen after the amount: the employee taps the nearby player to charge. */
export default function PosPick({ busy, onPick }: { busy: boolean; onPick: (target: number) => void }) {
  const lang = useLang();
  const amount = useAppSelector((s) => Number(s.pos.draft.amount) || 0);
  const [players, setPlayers] = useState<BillingNearbyPlayer[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    fetchNui<BillingNearbyPlayer[]>("posNearby", {}, { mockData: MOCK_BILLING_NEARBY, mockDelay: 300 })
      .then((list) => setPlayers(Array.isArray(list) ? list : []))
      .catch(() => setPlayers([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const refresh = () => {
    setLoading(true);
    load();
  };

  const row = (player: BillingNearbyPlayer) => (
    <button
      type="button"
      disabled={busy}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onPick(player.source)}
      className="flex h-[3.4vh] w-full cursor-pointer items-center gap-[0.8vh] rounded-[0.8vh] px-[0.8vh] bg-[rgba(255,255,255,0.05)] text-left transition-colors duration-150 enabled:hover:bg-[rgba(54,255,159,0.1)] enabled:active:bg-[rgba(54,255,159,0.16)] disabled:cursor-default disabled:opacity-50"
    >
      <UserRound className="size-[1.6vh] shrink-0" style={{ color: POS.green }} />
      <span className="min-w-0 flex-1 truncate text-[1.3vh] font-medium">{player.name}</span>
      <span className="shrink-0 text-[1.1vh] font-semibold tabular-nums" style={{ color: POS.text50 }}>
        #{player.source}
      </span>
    </button>
  );

  return (
    <div className="flex h-full flex-col gap-[0.8vh] p-[1.2vh]" style={{ background: POS.screen }}>
      <div className="flex shrink-0 items-center justify-between gap-[0.8vh]">
        <div className="flex min-w-0 flex-col gap-[0.3vh]">
          <span className="text-[1.1vh] leading-none font-semibold tabular-nums" style={{ color: POS.text50 }}>
            {formatBankMoney(amount)}
          </span>
          <span className="truncate text-[1.4vh] leading-none font-semibold">{lang("UI_BILLING_POS_PICK")}</span>
        </div>
        <button
          type="button"
          disabled={loading || busy}
          title={lang("UI_BILLING_NEARBY_REFRESH")}
          aria-label={lang("UI_BILLING_NEARBY_REFRESH")}
          onMouseDown={(e) => e.preventDefault()}
          onClick={refresh}
          className="flex size-[3vh] shrink-0 cursor-pointer items-center justify-center rounded-[0.8vh] bg-[rgba(255,255,255,0.05)] transition-colors duration-150 enabled:hover:bg-[rgba(255,255,255,0.1)] disabled:cursor-default"
          style={{ color: POS.green }}
        >
          <RotateCw className={cn("size-[1.5vh]", loading && "animate-spin")} />
        </button>
      </div>
      <VirtualList
        items={players}
        renderItem={row}
        estimateSize={38}
        gap={4}
        loading={loading}
        getItemKey={(p) => p.source}
        className="min-h-0 w-full flex-1"
        empty={
          <div className="flex h-full items-center justify-center px-[1vh] text-center text-[1.2vh] font-medium" style={{ color: POS.text50 }}>
            {lang("UI_BILLING_NEARBY_EMPTY")}
          </div>
        }
      />
    </div>
  );
}
