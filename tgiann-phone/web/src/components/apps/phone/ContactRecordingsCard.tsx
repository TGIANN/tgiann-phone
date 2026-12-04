import { useMemo } from "react";
import { Loader2, Mic, Pause, Play } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { formatLogDateTime } from "@/lib/format";
import { useVoicePlayer } from "@/hooks/useVoicePlayer";
import { seekVoice, toggleVoice } from "@/lib/voicePlayer";
import { formatVoiceDuration } from "@/components/apps/voice/voiceUtils";
import VoiceProgress from "@/components/apps/voice/VoiceProgress";
import type { CallEntry } from "@/store/callsSlice";

const RED = "#fd5068";

/** Recorded calls with this contact (recents rows carrying a recording): date, length, play. */
export default function ContactRecordingsCard({ number }: { number: string }) {
  const lang = useLang();
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const recents = useAppSelector((s) => s.calls.recents);
  const logs = useMemo(() => recents.filter((c) => c.number === number && c.recordingUrl), [recents, number]);

  return (
    <div
      className="w-full rounded-[calc(var(--u)*12)] px-[calc(var(--u)*16)] py-[calc(var(--u)*6)]"
      style={{ background: dark ? "#1f2228" : "#ffffff", boxShadow: "0 calc(var(--u)*4) calc(var(--u)*12) rgba(0,0,0,0.04)" }}
    >
      {logs.length === 0 && (
        <p className="py-[calc(var(--u)*14)] text-center text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
          {lang("UI_CT_NO_RECORDINGS")}
        </p>
      )}
      {logs.map((log, i) => (
        <RecordingRow key={log.id} log={log} divider={i < logs.length - 1} />
      ))}
    </div>
  );
}

function RecordingRow({ log, divider }: { log: CallEntry; divider: boolean }) {
  const t = useSettingsTheme();
  const key = `call:${log.id}`;
  const player = useVoicePlayer(key);
  const durationMs = (log.duration ?? 0) * 1000;
  const active = player.status !== "idle";

  return (
    <div className="relative py-[calc(var(--u)*10)]">
      <div className="flex items-center gap-[calc(var(--u)*8)]">
        <Mic className="w-[calc(var(--u)*16)] shrink-0" strokeWidth={2} style={{ color: active ? RED : t.text }} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: active ? RED : t.text }}>
            {formatLogDateTime(log.time)}
          </span>
          <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] tabular-nums" style={{ color: "#6b7280" }}>
            {formatVoiceDuration(durationMs)}
          </span>
        </div>
        <button
          onClick={() => void toggleVoice(key, log.recordingUrl ?? "", durationMs)}
          className="flex size-[calc(var(--u)*36)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-110 active:scale-92"
          style={{ background: t.text, color: t.card }}
        >
          {player.status === "loading" ? (
            <Loader2 className="w-[calc(var(--u)*16)] animate-spin" strokeWidth={2.4} />
          ) : player.status === "playing" ? (
            <Pause className="w-[calc(var(--u)*14)] fill-current" strokeWidth={0} />
          ) : (
            <Play className="ml-[calc(var(--u)*2)] w-[calc(var(--u)*14)] fill-current" strokeWidth={0} />
          )}
        </button>
      </div>
      {active && (
        <div className="mt-[calc(var(--u)*8)]">
          <VoiceProgress positionMs={player.positionMs} durationMs={player.durationMs || durationMs} onSeek={seekVoice} />
        </div>
      )}
      {divider && <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*24)] right-0 h-px" style={{ background: t.divider }} />}
    </div>
  );
}

