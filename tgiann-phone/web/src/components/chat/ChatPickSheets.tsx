import MediaPickerSheet from "@/components/MediaPickerSheet";
import ContactPickSheet from "@/components/chat/ContactPickSheet";
import NotePickSheet from "@/components/chat/NotePickSheet";
import VoicePickSheet from "@/components/chat/VoicePickSheet";
import LocationPickSheet from "@/components/chat/LocationPickSheet";
import type { ChatAttachment } from "@/types/phone";

export type ChatPickKind = "media" | "contact" | "note" | "voice" | "location";

/** Open picker; `replace` = id of the own message whose card the pick swaps. */
export interface ChatPickState {
  kind: ChatPickKind;
  replace: number | null;
}

interface ChatPickSheetsProps {
  pick: ChatPickState | null;
  onClose: () => void;
  onMedia: (media: string[]) => void;
  /** A card was chosen; `replace` carries the message to update, null sends a new one. */
  onCard: (attachment: ChatAttachment, replace: number | null) => void;
}

/** Gallery and card pickers of the chat screen. */
export default function ChatPickSheets({ pick, onClose, onMedia, onCard }: ChatPickSheetsProps) {
  const replace = pick?.replace ?? null;
  const choose = (attachment: ChatAttachment) => {
    onClose();
    onCard(attachment, replace);
  };

  return (
    <>
      <MediaPickerSheet open={pick?.kind === "media"} onClose={onClose} onDone={onMedia} max={20} />
      <ContactPickSheet
        open={pick?.kind === "contact"}
        onClose={onClose}
        onPick={(contact) => choose({ type: "contact", name: contact.name, number: contact.number, avatarUrl: contact.avatarUrl })}
      />
      <NotePickSheet open={pick?.kind === "note"} onClose={onClose} onPick={(note) => choose({ type: "note", title: note.title, body: note.body })} />
      <VoicePickSheet
        open={pick?.kind === "voice"}
        onClose={onClose}
        onPick={(memo) => choose({ type: "voice", name: memo.name, url: memo.url, duration: memo.duration })}
      />
      <LocationPickSheet open={pick?.kind === "location"} onClose={onClose} onPick={choose} />
    </>
  );
}
