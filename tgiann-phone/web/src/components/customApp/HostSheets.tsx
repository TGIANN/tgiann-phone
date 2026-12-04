import ContactPickSheet from "@/components/chat/ContactPickSheet";
import MediaPickerSheet from "@/components/MediaPickerSheet";
import ColorPickerSheet from "@/components/customApp/ColorPickerSheet";
import VoiceRecordSheet from "@/components/customApp/VoiceRecordSheet";
import NotePickSheet from "@/components/chat/NotePickSheet";
import VoicePickSheet from "@/components/chat/VoicePickSheet";
import LocationPickSheet from "@/components/chat/LocationPickSheet";
import type { ChatAttachment } from "@/types/phone";
import { closeSheet, useHostState } from "@/components/customApp/hostStore";
import { contactFromPhone } from "@/components/customApp/hostPickers";

const GALLERY_MULTI_MAX = 10;

/** Pickers custom apps open through components / legacy helpers (one at a time). */
export default function HostSheets() {
  const sheet = useHostState((s) => s.sheet);
  const contact = sheet?.kind === "contact" ? sheet : null;
  const gallery = sheet?.kind === "gallery" ? sheet : null;
  const color = sheet?.kind === "color" ? sheet : null;
  const card = sheet?.kind === "card" ? sheet : null;
  const record = sheet?.kind === "voiceRecord" ? sheet : null;
  const cancelCard = () => {
    if (!card) return;
    closeSheet(card);
    card.onCancel();
  };
  const pickCard = (attachment: ChatAttachment) => {
    if (!card) return;
    closeSheet(card);
    card.onPick(attachment);
  };

  return (
    <>
      <ContactPickSheet
        open={contact !== null}
        onClose={() => {
          if (!contact) return;
          closeSheet(contact);
          contact.onCancel();
        }}
        onPick={(picked) => {
          if (!contact) return;
          closeSheet(contact);
          contact.onPick(contactFromPhone(picked));
        }}
        onNumber={
          contact?.allowNumber
            ? (number) => {
                closeSheet(contact);
                contact.onPick({ number });
              }
            : undefined
        }
      />
      <MediaPickerSheet
        open={gallery !== null}
        kind={gallery?.media}
        max={gallery?.multi ? GALLERY_MULTI_MAX : 1}
        onDone={(urls, types) => gallery?.onDone(urls, types)}
        onClose={() => {
          if (!gallery) return;
          closeSheet(gallery);
          gallery.onCancel();
        }}
      />
      <ColorPickerSheet request={color} />
      <NotePickSheet open={card?.card === "note"} onClose={cancelCard} onPick={(note) => pickCard({ type: "note", title: note.title, body: note.body })} />
      <VoicePickSheet open={card?.card === "voice"} onClose={cancelCard} onPick={(memo) => pickCard({ type: "voice", name: memo.name, url: memo.url, duration: memo.duration })} />
      <LocationPickSheet open={card?.card === "location"} onClose={cancelCard} onPick={pickCard} />
      <VoiceRecordSheet
        open={record !== null}
        onDone={(attachment) => {
          if (!record) return;
          closeSheet(record);
          record.onDone(attachment);
        }}
        onCancel={() => {
          if (!record) return;
          closeSheet(record);
          record.onCancel();
        }}
      />
    </>
  );
}
