import { useState, type CSSProperties } from "react";
import { faLink, faMessage, faTowerBroadcast, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { useRequestTDrop } from "@/hooks/useRequestTDrop";
import type { GalleryItem } from "@/store/gallerySlice";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import ContactPickSheet from "@/components/chat/ContactPickSheet";
import { FaIcon } from "@/components/ui/FaIcon";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { sendChat } from "@/lib/chatSend";
import { copyText } from "@/lib/clipboard";
import { MOCK_CHAT_SEND } from "@/dev/mockNui";
import { galleryToast } from "@/components/apps/gallery/galleryToast";

const ACCENT = "#0089ff";

interface GalleryShareSheetProps {
  open: boolean;
  item: GalleryItem;
  onClose: () => void;
}

/** Share a photo / video: as a message, over TDrop, or as a copied link. */
export default function GalleryShareSheet({ open, item, onClose }: GalleryShareSheetProps) {
  const lang = useLang();
  const t = useSettingsTheme();
  const requestTDrop = useRequestTDrop();
  const [picking, setPicking] = useState(false);

  const sendTo = async (to: string) => {
    const sent = await sendChat("sms", { to, media: [item.url] }, MOCK_CHAT_SEND);
    if (sent) galleryToast("UI_GAL_SENT");
  };

  const rows: { icon: IconDefinition; key: string; run: () => void }[] = [
    { icon: faMessage, key: "UI_GAL_SHARE_MESSAGES", run: () => setPicking(true) },
    {
      icon: faTowerBroadcast,
      key: "UI_GAL_SHARE_TDROP",
      run: () => {
        onClose();
        requestTDrop({ kind: "media", url: item.url, mediaType: item.type, orientation: item.orientation ?? "landscape" });
      },
    },
    {
      icon: faLink,
      key: "UI_GAL_COPY_LINK",
      run: () => {
        onClose();
        copyText(item.url);
        galleryToast("UI_GAL_COPIED");
      },
    },
  ];

  const closePicker = () => {
    setPicking(false);
    onClose();
  };

  return (
    <>
      <Sheet open={open && !picking} onClose={onClose} title={lang("UI_GAL_SHARE")} zClass="z-40">
        <div className="flex flex-col px-[calc(var(--u)*16)] pb-[calc(var(--u)*34)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
          {rows.map(({ icon, key, run }) => (
            <button
              key={key}
              type="button"
              onClick={run}
              className="flex h-[calc(var(--u)*56)] cursor-pointer items-center gap-[calc(var(--u)*14)] rounded-[calc(var(--u)*14)] px-[calc(var(--u)*12)] text-left transition duration-150 hover:bg-[var(--row-hover)] active:scale-98"
              style={{ color: t.text, "--row-hover": t.card } as CSSProperties}
            >
              <span className="flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(0,137,255,0.12)", color: ACCENT }}>
                <FaIcon icon={icon} className="size-[calc(var(--u)*16)]" />
              </span>
              <span className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium">{lang(key)}</span>
            </button>
          ))}
        </div>
      </Sheet>
      <ContactPickSheet
        open={picking}
        title={lang("UI_GAL_SEND_TO")}
        onClose={closePicker}
        onPick={(contact) => {
          closePicker();
          void sendTo(contact.number);
        }}
        onNumber={(number) => {
          closePicker();
          void sendTo(number);
        }}
      />
    </>
  );
}
