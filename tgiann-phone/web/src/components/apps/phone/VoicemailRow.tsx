import { memo } from "react";
import { fetchNui } from "@/lib/nui";
import { Loader2, MoreHorizontal, Pause, Phone, Play, Trash2 } from "lucide-react";
import type { PhoneVoicemail } from "@/types/phone";
import { useAppDispatch } from "@/app/hooks";
import { markVoicemailListened, removeVoicemail } from "@/store/callsSlice";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useLang } from "@/hooks/useLang";
import { useDisplayName } from "@/hooks/useContactName";
import { formatCallTime } from "@/lib/format";
import { startCall } from "@/lib/call";
import { useVoicePlayer } from "@/hooks/useVoicePlayer";
import { seekVoice, toggleVoice } from "@/lib/voicePlayer";
import { formatVoiceDuration } from "@/components/apps/voice/voiceUtils";
import VoiceProgress from "@/components/apps/voice/VoiceProgress";
import Avatar from "@/components/Avatar";
import { useCallAvatar } from "@/components/call/useCallInfo";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface VoicemailRowProps {
  entry: PhoneVoicemail;
  divider: boolean;
}

/** One voicemail: who left it, when, how long; play inline, call back or delete from the menu. */
function VoicemailRow({ entry, divider }: VoicemailRowProps) {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const name = useDisplayName(entry.number);
  const avatar = useCallAvatar(entry.number);
  const key = `vm:${entry.id}`;
  const player = useVoicePlayer(key);
  const active = player.status !== "idle";

  const play = () => {
    void toggleVoice(key, entry.url, entry.duration);
    if (!entry.listened) {
      dispatch(markVoicemailListened(entry.id));
      fetchNui("voicemailListened", { id: entry.id }, { mockData: true }).catch(() => {});
    }
  };

  const remove = () => {
    dispatch(removeVoicemail(entry.id));
    fetchNui("voicemailDelete", { id: entry.id }, { mockData: true }).catch(() => {});
  };

  return (
    <div className="relative py-[calc(var(--u)*10)]">
      <div className="flex items-center gap-[calc(var(--u)*12)]">
        <div className="relative shrink-0">
          <Avatar src={avatar} name={name} initialSize={18} className="size-[calc(var(--u)*44)]" />
          {!entry.listened && <span className="absolute -left-[calc(var(--u)*2)] top-1/2 size-[calc(var(--u)*8)] -translate-y-1/2 rounded-full bg-[#0089ff]" />}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)]" style={{ color: t.text, fontWeight: entry.listened ? 500 : 600 }}>
            {name}
          </span>
          <span className="flex gap-[calc(var(--u)*8)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] tabular-nums" style={{ color: "#6b7280" }}>
            <span>{formatCallTime(entry.time, lang("UI_YESTERDAY"))}</span>
            <span>{formatVoiceDuration(entry.duration)}</span>
          </span>
        </div>
        <button
          onClick={play}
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
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <button className="flex size-[calc(var(--u)*28)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-60" style={{ color: "#6b7280" }}>
              <MoreHorizontal className="w-[calc(var(--u)*20)]" strokeWidth={1.8} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => void startCall(entry.number)}>
              <Phone strokeWidth={1.9} />
              {lang("UI_VM_CALL_BACK")}
            </DropdownMenuItem>
            <DropdownMenuItem danger onSelect={remove}>
              <Trash2 strokeWidth={1.9} />
              {lang("UI_VM_DELETE")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {active && (
        <div className="mt-[calc(var(--u)*8)] pl-[calc(var(--u)*56)]">
          <VoiceProgress positionMs={player.positionMs} durationMs={player.durationMs || entry.duration} onSeek={seekVoice} />
        </div>
      )}
      {divider && <span className="pointer-events-none absolute bottom-0 left-[calc(var(--u)*56)] right-0 h-px" style={{ background: t.divider }} />}
    </div>
  );
}

export default memo(VoicemailRow);
