import { AudioLines, Camera, Images, ImagePlay, MapPin, Mic, Sticker, StickyNote, UserRound, type LucideIcon } from "lucide-react";
import { faDollarSign } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import { useLang } from "@/hooks/useLang";
import { useBlurFx } from "@/hooks/useBlurFx";
import Popover from "@/components/Popover";
import { useChatAttachment } from "@/components/chat/ChatContext";
import { useChatTheme } from "@/components/chat/useChatTheme";

export interface AttachActions {
  onGallery: () => void;
  onCamera: () => void;
  onContact: () => void;
  onNote: () => void;
  /** Share a saved recording from the Voice Recorder app. */
  onVoice: () => void;
  /** Record a voice message right here. */
  onRecord: () => void;
  /** Share a map point (current location, waypoint, saved place). */
  onLocation: () => void;
  /** Send or ask for money (phone number apps). */
  onMoney?: () => void;
  /** GIPHY pickers. */
  onGif?: () => void;
  onSticker?: () => void;
}

interface AttachSheetProps extends AttachActions {
  open: boolean;
  onClose: () => void;
}

/** Plus-button panel over the input bar (Figma 239:4590): a labelled tile per attachment the chat app supports. */
export default function AttachSheet({ open, onClose, onGallery, onCamera, onContact, onNote, onVoice, onRecord, onLocation, onMoney, onGif, onSticker }: AttachSheetProps) {
  const lang = useLang();
  const { colors, input } = useChatTheme();
  const blurFx = useBlurFx();
  const contact = useChatAttachment("contact");
  const note = useChatAttachment("note");
  const voice = useChatAttachment("voice");
  const location = useChatAttachment("location");
  const money = useChatAttachment("money");

  const items: { icon: LucideIcon | typeof faDollarSign; label: string; onPress?: () => void; hidden?: boolean }[] = [
    { icon: Images, label: lang("UI_ATT_GALLERY"), onPress: onGallery },
    { icon: Camera, label: lang("UI_ATT_CAMERA"), onPress: onCamera },
    { icon: ImagePlay, label: lang("UI_ATT_GIF"), onPress: onGif, hidden: !onGif },
    { icon: Sticker, label: lang("UI_ATT_STICKER"), onPress: onSticker, hidden: !onSticker },
    { icon: MapPin, label: lang("UI_ATT_LOCATION"), onPress: onLocation, hidden: !location },
    { icon: UserRound, label: lang("UI_ATT_CONTACT"), onPress: onContact, hidden: !contact },
    { icon: StickyNote, label: lang("UI_ATT_NOTE"), onPress: onNote, hidden: !note },
    { icon: Mic, label: lang("UI_ATT_RECORD"), onPress: onRecord, hidden: !voice },
    { icon: AudioLines, label: lang("UI_ATT_VOICE"), onPress: onVoice, hidden: !voice },
    { icon: faDollarSign, label: lang("UI_ATT_MONEY"), onPress: onMoney, hidden: !money || !onMoney },
  ];

  return (
    <Popover
      open={open}
      onClose={onClose}
      origin="bottom left"
      glass={blurFx}
      glassBlur={8}
      zClass="z-20"
      className="left-[calc(var(--u)*16)] grid grid-cols-4 gap-x-[calc(var(--u)*14)] gap-y-[calc(var(--u)*12)] rounded-[calc(var(--u)*20)] p-[calc(var(--u)*16)]"
      style={{
        bottom: `calc(var(--u) * ${input.barHeight + 16})`,
        background: colors.sheetBg,
        boxShadow: "0 calc(var(--u)*10) calc(var(--u)*30) rgba(0,0,0,0.25)",
      }}
    >
            {items.filter((item) => !item.hidden && item.onPress).map(({ icon: Icon, label, onPress }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  onClose();
                  onPress?.();
                }}
                className="group flex w-[calc(var(--u)*58)] cursor-pointer flex-col items-center gap-[calc(var(--u)*6)] outline-none"
              >
                <span className="flex size-[calc(var(--u)*48)] items-center justify-center rounded-full transition duration-150 group-hover:opacity-75 group-active:scale-92" style={{ background: colors.sheetTile, color: colors.text }}>
                  {"iconName" in Icon ? <FaIcon icon={Icon} className="size-[calc(var(--u)*20)]" /> : <Icon className="w-[calc(var(--u)*22)]" strokeWidth={1.8} />}
                </span>
                <span className="w-full truncate text-center text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] font-medium" style={{ color: colors.muted }}>
                  {label}
                </span>
              </button>
            ))}
    </Popover>
  );
}
