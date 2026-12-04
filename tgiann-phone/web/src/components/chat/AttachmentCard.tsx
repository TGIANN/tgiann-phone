import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { Check, Loader2, Mic, Pause, Play, StickyNote, UserPlus } from "lucide-react";
import type { ChatAttachment } from "@/types/phone";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openContactEditorWith } from "@/store/contactsSlice";
import { upsertNote, type PhoneNote } from "@/store/notesSlice";
import { upsertMemo, type VoiceMemo } from "@/store/voiceSlice";
import { openApp } from "@/store/phoneSlice";
import { useLang } from "@/hooks/useLang";
import { formatPhoneNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import Avatar from "@/components/Avatar";
import VoiceProgress from "@/components/apps/voice/VoiceProgress";
import { formatVoiceDuration } from "@/components/apps/voice/voiceUtils";
import { useVoicePlayer } from "@/hooks/useVoicePlayer";
import { seekVoice, toggleVoice } from "@/lib/voicePlayer";
import { MOCK_VOICE_SAVE } from "@/dev/mockNui";
import { useChatTheme } from "@/components/chat/useChatTheme";
import { chatLocationOf } from "@/components/chat/chatLocation";
import LocationCard from "@/components/chat/LocationCard";

interface AttachmentCardProps {
  attachment: ChatAttachment;
  own: boolean;
}

/** Shared contact / note / voice / location inside a bubble; the receiver can keep it with one tap. */
export default function AttachmentCard({ attachment, own }: AttachmentCardProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const notesLoaded = useAppSelector((s) => s.notes.loaded);
  const voiceLoaded = useAppSelector((s) => s.voice.loaded);
  const alreadyContact = useAppSelector((s) => attachment.type === "contact" && s.contacts.contacts.some((c) => c.number === attachment.number));
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const { colors, shape } = useChatTheme();

  const cardStyle = { ...(own ? { background: colors.ownBubble, color: colors.ownText } : { background: colors.otherBubble, color: colors.otherText }), borderRadius: `calc(var(--u) * ${shape.cardRadius})` };
  const mutedColor = own ? colors.cardMutedOwn : colors.cardMutedOther;
  const actionStyle = own ? { background: colors.cardActionOwn, color: colors.ownText } : { background: colors.cardActionOther, color: colors.otherText };

  const saveContact = () => {
    if (attachment.type !== "contact") return;
    dispatch(openContactEditorWith({ name: attachment.name, number: attachment.number }));
    dispatch(openApp("phone"));
  };

  const saveNote = async () => {
    if (attachment.type !== "note" || busy || saved) return;
    setBusy(true);
    try {
      const note = await fetchNui<PhoneNote | null>("noteSave", { title: attachment.title, body: attachment.body }, { mockData: { id: 999, title: attachment.title, body: attachment.body, favorite: false, locked: false, createdAt: Date.now(), updatedAt: Date.now() }, mockDelay: 200 });
      if (note?.id) {
        if (notesLoaded) dispatch(upsertNote(note));
        setSaved(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const saveVoice = async () => {
    if (attachment.type !== "voice" || busy || saved) return;
    setBusy(true);
    try {
      const memo = await fetchNui<VoiceMemo | null>("voiceSave", { url: attachment.url, name: attachment.name, duration: attachment.duration }, { mockData: MOCK_VOICE_SAVE, mockDelay: 200 });
      if (memo?.id) {
        if (voiceLoaded) dispatch(upsertMemo(memo));
        setSaved(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const action = (label: string, icon: React.ReactNode, onPress: () => void, done: boolean) => (
    <button
      onClick={onPress}
      disabled={done}
      className={cn(
        "mt-[calc(var(--u)*10)] flex h-[calc(var(--u)*34)] w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*6)] rounded-full text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium transition duration-150 hover:brightness-110 active:scale-97",
        done && "cursor-default opacity-70"
      )}
      style={actionStyle}
    >
      {done ? <Check className="w-[calc(var(--u)*15)]" strokeWidth={2.4} /> : icon}
      {done ? lang("UI_MSG_SAVED") : label}
    </button>
  );

  const location = chatLocationOf(attachment);
  if (location) return <LocationCard location={location} cardStyle={cardStyle} mutedColor={mutedColor} />;

  if (attachment.type === "voice") {
    return <VoiceCard attachment={attachment} own={own} cardStyle={cardStyle} mutedColor={mutedColor} actionStyle={actionStyle} onSave={() => void saveVoice()} saved={saved} action={action} />;
  }

  if (attachment.type === "contact") {
    return (
      <div className="w-[calc(var(--u)*230)] p-[calc(var(--u)*12)]" style={cardStyle}>
        <div className="flex items-center gap-[calc(var(--u)*10)]">
          <Avatar src={attachment.avatarUrl} name={attachment.name} initialSize={18} className="size-[calc(var(--u)*44)] shrink-0" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium">{attachment.name}</span>
            <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: mutedColor }}>
              {formatPhoneNumber(attachment.number)}
            </span>
          </div>
        </div>
        {!own && action(lang("UI_MSG_SAVE_CONTACT"), <UserPlus className="w-[calc(var(--u)*15)]" strokeWidth={2} />, saveContact, alreadyContact)}
      </div>
    );
  }

  if (attachment.type !== "note") return null;

  return (
    <div className="w-[calc(var(--u)*230)] p-[calc(var(--u)*12)]" style={cardStyle}>
      <div className="flex items-center gap-[calc(var(--u)*8)]">
        <StickyNote className="w-[calc(var(--u)*16)] shrink-0" strokeWidth={2} style={{ color: own ? "#ffffff" : "#f6b100" }} />
        <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium">{attachment.title || lang("UI_MSG_NOTE_UNTITLED")}</span>
      </div>
      {attachment.body && (
        <p className="mt-[calc(var(--u)*6)] line-clamp-4 whitespace-pre-wrap break-words text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: mutedColor }}>
          {attachment.body}
        </p>
      )}
      {!own && action(lang("UI_MSG_SAVE_NOTE"), <StickyNote className="w-[calc(var(--u)*15)]" strokeWidth={2} />, () => void saveNote(), saved)}
    </div>
  );
}

interface VoiceCardProps {
  attachment: Extract<ChatAttachment, { type: "voice" }>;
  own: boolean;
  cardStyle: React.CSSProperties;
  mutedColor: string;
  actionStyle: React.CSSProperties;
  onSave: () => void;
  saved: boolean;
  action: (label: string, icon: React.ReactNode, onPress: () => void, done: boolean) => React.ReactNode;
}

/** Shared voice memo: play disc, name, length; a seek row once the clip is loaded. */
function VoiceCard({ attachment, own, cardStyle, mutedColor, actionStyle, onSave, saved, action }: VoiceCardProps) {
  const lang = useLang();
  const key = `msg:${attachment.url}`;
  const player = useVoicePlayer(key);
  const active = player.status !== "idle";
  const { colors } = useChatTheme();
  const disc = own ? { background: colors.actionVeilOwn, color: colors.ownText } : actionStyle;

  return (
    <div className="w-[calc(var(--u)*230)] p-[calc(var(--u)*12)]" style={cardStyle}>
      <div className="flex items-center gap-[calc(var(--u)*10)]">
        <button
          onClick={() => void toggleVoice(key, attachment.url, attachment.duration)}
          className="flex size-[calc(var(--u)*40)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-110 active:scale-92"
          style={disc}
        >
          {player.status === "loading" ? (
            <Loader2 className="w-[calc(var(--u)*18)] animate-spin" strokeWidth={2.4} />
          ) : player.status === "playing" ? (
            <Pause className="w-[calc(var(--u)*16)] fill-current" strokeWidth={0} />
          ) : (
            <Play className="ml-[calc(var(--u)*2)] w-[calc(var(--u)*16)] fill-current" strokeWidth={0} />
          )}
        </button>
        <div className="flex min-w-0 flex-col">
          <span className="flex items-center gap-[calc(var(--u)*5)] truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium">
            <Mic className="w-[calc(var(--u)*13)] shrink-0" strokeWidth={2.2} style={{ color: own ? "#ffffff" : "#fd5068" }} />
            <span className="truncate">{attachment.name}</span>
          </span>
          <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] tabular-nums" style={{ color: mutedColor }}>
            {formatVoiceDuration(attachment.duration)}
          </span>
        </div>
      </div>
      {active && (
        <div className="mt-[calc(var(--u)*8)]">
          <VoiceProgress positionMs={player.positionMs} durationMs={player.durationMs || attachment.duration} onSeek={seekVoice} onAccent={own} />
        </div>
      )}
      {!own && action(lang("UI_MSG_SAVE_VOICE"), <Mic className="w-[calc(var(--u)*15)]" strokeWidth={2} />, onSave, saved)}
    </div>
  );
}
