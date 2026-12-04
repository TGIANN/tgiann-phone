import { useMemo } from "react";
import { ArrowDownRight, ArrowUpLeft, Ban, type LucideIcon } from "lucide-react";
import type { CallEntry, CallDirection } from "@/store/callsSlice";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { formatLogDateTime, formatPhoneNumber } from "@/lib/format";

const RED = "#ff453a";

const DIRECTION_ICONS: Record<CallDirection, { icon: LucideIcon; red?: boolean }> = {
  incoming: { icon: ArrowDownRight },
  outgoing: { icon: ArrowUpLeft },
  missed: { icon: ArrowDownRight, red: true },
  blocked: { icon: Ban, red: true },
};

/** Call history card of the contact panel — this contact's entries from recents. */
export default function ContactLogCard({ number }: { number: string }) {
  const lang = useLang();
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const recents = useAppSelector((s) => s.calls.recents);

  const logs = useMemo(() => recents.filter((c) => c.number === number), [recents, number]);

  const statusLine = (log: CallEntry): string | null => {
    if (log.direction === "missed") return lang("UI_CT_LOG_MISSED_RANG").replace("%s", String(log.duration ?? 0));
    if (log.direction === "blocked" || log.duration === undefined) {
      const dir = lang(log.direction === "incoming" ? "UI_CT_LOG_INCOMING" : "UI_CT_LOG_OUTGOING");
      return `${dir} (${lang("UI_CT_LOG_NOT_CONNECTED")})`;
    }
    return null;
  };

  return (
    <div
      className="w-full rounded-[calc(var(--u)*12)] px-[calc(var(--u)*16)] py-[calc(var(--u)*6)]"
      style={{ background: dark ? "#1f2228" : "#ffffff", boxShadow: "0 calc(var(--u)*4) calc(var(--u)*12) rgba(0,0,0,0.04)" }}
    >
      {logs.length === 0 && (
        <p className="py-[calc(var(--u)*14)] text-center text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
          {lang("UI_CALLS_EMPTY")}
        </p>
      )}
      {logs.map((log, i) => {
        const dir = DIRECTION_ICONS[log.direction];
        const DirIcon = dir.icon;
        const extra = statusLine(log);
        return (
          <div key={log.id} className="relative py-[calc(var(--u)*10)]">
            <div className="flex items-center gap-[calc(var(--u)*8)]">
              <DirIcon className="w-[calc(var(--u)*16)]" strokeWidth={2} style={{ color: dir.red ? RED : t.text }} />
              <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.text }}>
                {formatLogDateTime(log.time)}
              </span>
            </div>
            <p className="ml-[calc(var(--u)*24)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: "#6b7280" }}>
              {formatPhoneNumber(log.number)}
              {!extra && ` ${lang(log.direction === "incoming" ? "UI_CT_LOG_INCOMING" : "UI_CT_LOG_OUTGOING")} ${log.duration} s`}
            </p>
            {extra && (
              <p className="ml-[calc(var(--u)*24)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: "#6b7280" }}>
                {extra}
              </p>
            )}
            {i < logs.length - 1 && (
              <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*24)] right-0 h-px" style={{ background: t.divider }} />
            )}
          </div>
        );
      })}
    </div>
  );
}
