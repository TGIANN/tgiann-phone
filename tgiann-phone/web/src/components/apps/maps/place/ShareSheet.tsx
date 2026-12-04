import { useState, type CSSProperties } from "react";
import { Copy, MessageCircle, Radio, type LucideIcon } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useAppSelector } from "@/app/hooks";
import { useRequestTDrop } from "@/hooks/useRequestTDrop";
import type { PhoneContact } from "@/types/phone";
import type { MapPoint } from "@/types/maps";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import ContactPickSheet from "@/components/chat/ContactPickSheet";
import { locationAttachment } from "@/components/chat/chatLocation";
import { sendChat } from "@/lib/chatSend";
import { copyText } from "@/lib/clipboard";
import { formatCoords } from "@/lib/maps/format";
import { MOCK_CHAT_SEND } from "@/dev/mockNui";
import { mapsToast } from "@/components/apps/maps/routeActions";
import { MAPS_ACCENT, useMapsTheme } from "@/components/apps/maps/mapsTheme";

interface ShareSheetProps {
  open: boolean;
  point: MapPoint;
  label: string;
  onClose: () => void;
}

/** Share a map point: as a location message, over TDrop, or as copied coordinates. */
export default function ShareSheet({ open, point, label, onClose }: ShareSheetProps) {
  const lang = useLang();
  const t = useMapsTheme();
  const requestTDrop = useRequestTDrop();
  const locationSharing = useAppSelector((s) => s.phone.locationSharing);
  const [picking, setPicking] = useState(false);

  const sendTo = async (contact: PhoneContact) => {
    setPicking(false);
    const attachment = locationAttachment(point.x, point.y, label);
    const sent = await sendChat("sms", { to: contact.number, attachment }, MOCK_CHAT_SEND);
    if (sent) mapsToast("UI_MAPS_SENT");
  };

  const rows: { icon: LucideIcon; key: string; run: () => void }[] = [
    ...(locationSharing
      ? [
          { icon: MessageCircle, key: "UI_MAPS_SHARE_MESSAGES", run: () => setPicking(true) },
          { icon: Radio, key: "UI_MAPS_SHARE_TDROP", run: () => requestTDrop({ kind: "location", x: point.x, y: point.y, label }) },
        ]
      : []),
    {
      icon: Copy,
      key: "UI_MAPS_COPY_COORDS",
      run: () => {
        copyText(formatCoords(point.x, point.y));
        mapsToast("UI_MAPS_COPIED");
      },
    },
  ];

  return (
    <>
      <Sheet open={open && !picking} onClose={onClose} title={lang("UI_MAPS_SHARE_TITLE")} theme="maps" zClass="z-40">
        <div className="flex flex-col px-[calc(var(--u)*16)] pb-[calc(var(--u)*34)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
          {rows.map(({ icon: Icon, key, run }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                if (key !== "UI_MAPS_SHARE_MESSAGES") onClose();
                run();
              }}
              className="flex h-[calc(var(--u)*56)] cursor-pointer items-center gap-[calc(var(--u)*14)] rounded-[calc(var(--u)*14)] px-[calc(var(--u)*12)] text-left transition duration-150 hover:bg-[var(--row-hover)] active:scale-98"
              style={{ color: t.text, "--row-hover": t.press } as CSSProperties}
            >
              <span className="flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(0,137,255,0.12)", color: MAPS_ACCENT }}>
                <Icon className="size-[calc(var(--u)*18)]" strokeWidth={2} />
              </span>
              <span className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium">{lang(key)}</span>
            </button>
          ))}
        </div>
      </Sheet>
      <ContactPickSheet
        open={picking}
        title={lang("UI_MAPS_SEND_TO")}
        onClose={() => {
          setPicking(false);
          onClose();
        }}
        onPick={(contact) => {
          onClose();
          void sendTo(contact);
        }}
      />
    </>
  );
}
