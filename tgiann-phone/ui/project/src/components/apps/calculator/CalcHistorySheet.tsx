import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { calcRecall } from "@/store/calculatorSlice";
import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import { useSettingsTheme } from "@/components/apps/settings/theme";

/** Past calculations, newest first; tapping one puts its result back on the display. */
export default function CalcHistorySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const history = useAppSelector((s) => s.calculator.history);

  return (
    <Sheet open={open} onClose={onClose} title={lang("UI_CALC_HISTORY")} height={460} zClass="z-40">
      <div className="relative h-full">
        {history.length === 0 ? (
          <p className="pt-[calc(var(--u)*120)] text-center text-[calc(var(--u)*14)]" style={{ color: t.muted }}>
            {lang("UI_CALC_NO_HISTORY")}
          </p>
        ) : (
          <VirtualList
            items={history}
            estimateSize={64}
            paddingStart={56}
            paddingEnd={30}
            className="absolute inset-0 px-[calc(var(--u)*16)]"
            renderItem={(entry, i) => (
              <button
                type="button"
                onClick={() => {
                  dispatch(calcRecall(entry.result));
                  onClose();
                }}
                className="flex w-full cursor-pointer flex-col items-end rounded-[calc(var(--u)*14)] px-[calc(var(--u)*14)] py-[calc(var(--u)*10)] text-right transition duration-150 hover:bg-[rgba(127,127,127,0.12)]"
                style={{ borderBottom: i < history.length - 1 ? `1px solid ${t.divider}` : undefined }}
              >
                <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
                  {entry.expr} =
                </span>
                <span className="text-[calc(var(--u)*22)] leading-[calc(var(--u)*28)] font-medium tabular-nums" style={{ color: t.text }}>
                  {entry.result}
                </span>
              </button>
            )}
          />
        )}
      </div>
    </Sheet>
  );
}
