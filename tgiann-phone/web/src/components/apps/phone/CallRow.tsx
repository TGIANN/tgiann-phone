import { memo } from "react";
import { ArrowDownRight, ArrowUpLeft, Ban, Info, type LucideIcon } from "lucide-react";
import type { CallEntry, CallDirection } from "@/store/callsSlice";
import { setCallDetailNumber } from "@/store/callsSlice";
import { useAppDispatch } from "@/app/hooks";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useLang } from "@/hooks/useLang";
import { formatCallTime, formatPhoneNumber } from "@/lib/format";
import { useDisplayName, useIsKnownNumber } from "@/hooks/useContactName";
import { startCall } from "@/lib/call";

const RED = "#ff453a";

const DIRECTION_ICONS: Record<CallDirection, { icon: LucideIcon; red?: boolean }> = {
  incoming: { icon: ArrowDownRight },
  outgoing: { icon: ArrowUpLeft },
  missed: { icon: ArrowDownRight, red: true },
  blocked: { icon: Ban, red: true },
};

interface CallRowProps {
  entry: CallEntry;
  divider: boolean;
}

/** One recents row: direction arrow, name, number, time and the info button. */
function CallRow({ entry, divider }: CallRowProps) {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const dir = DIRECTION_ICONS[entry.direction];
  const DirIcon = dir.icon;
  const name = useDisplayName(entry.number);
  const known = useIsKnownNumber(entry.number);

  return (
    <div className="relative flex h-[calc(var(--u)*70)] items-center justify-between">
      {/* Tapping the row calls the number back */}
      <button onClick={() => void startCall(entry.number)} className="flex min-w-0 cursor-pointer flex-col gap-[calc(var(--u)*2)] text-left transition duration-150 active:opacity-60">
        <div className="flex items-center gap-[calc(var(--u)*8)]">
          <DirIcon
            className="w-[calc(var(--u)*16)]"
            strokeWidth={2}
            style={{ color: dir.red ? RED : t.text }}
          />
          <span className="text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
            {name}
          </span>
        </div>
        <span className="ml-[calc(var(--u)*24)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: "#6b7280" }}>
          {known ? formatPhoneNumber(entry.number) : lang(entry.direction === "outgoing" ? "UI_CT_LOG_OUTGOING" : "UI_CT_LOG_INCOMING")}
        </span>
      </button>
      <div className="flex items-center gap-[calc(var(--u)*8)]">
        <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: "#6b7280" }}>
          {formatCallTime(entry.time, lang("UI_YESTERDAY"))}
        </span>
        <button
          onClick={() => dispatch(setCallDetailNumber(entry.number))}
          className="flex size-[calc(var(--u)*28)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-60 active:scale-90"
          style={{ color: "#6b7280" }}
        >
          <Info className="w-[calc(var(--u)*20)]" strokeWidth={1.8} />
        </button>
      </div>
      {divider && (
        <span
          className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*24)] right-0 h-px"
          style={{ background: t.divider }}
        />
      )}
    </div>
  );
}

export default memo(CallRow);
