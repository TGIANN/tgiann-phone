import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { Check, Copy, MessageCircle, MoreVertical, PenLine, Phone, Share2, Star, Video, type LucideIcon } from "lucide-react";
import type { ContactSaveResult, PhoneContact } from "@/types/phone";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  removeContact,
  setContactDetail,
  setContactEditor,
  upsertContact,
} from "@/store/contactsSlice";
import { setCallDetailNumber } from "@/store/callsSlice";
import { openApp } from "@/store/phoneSlice";
import { openDraft } from "@/store/chatSlice";
import { CHAT_SCREENS } from "@/lib/chatApps";
import { useRequestTDrop } from "@/hooks/useRequestTDrop";
import { useLang } from "@/hooks/useLang";
import { useBlurFx } from "@/hooks/useBlurFx";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { cn } from "@/lib/utils";
import { MOCK_CONTACT_DELETE } from "@/dev/mockNui";
import Avatar from "@/components/Avatar";
import Dialog from "@/components/Dialog";
import GlassButton from "@/components/GlassButton";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import Tooltip from "@/components/Tooltip";
import { copyText } from "@/lib/clipboard";
import { startCall } from "@/lib/call";
import { formatPhoneNumber } from "@/lib/format";
import ContactLogCard from "@/components/apps/phone/ContactLogCard";
import ContactRecordingsCard from "@/components/apps/phone/ContactRecordingsCard";
import ContactMorePopover from "@/components/apps/phone/ContactMorePopover";
import { TgiGlass } from "@/components/glass/TgiGlass";
import BackChevron from "@/components/BackChevron";

/** Contact panel (Figma 273:5224): actions, call logs and the bottom toolbar.
 *  The contact comes as a prop so the pop animation still has it after the store clears. */
export default function ContactDetail({ contact }: { contact: PhoneContact }) {
  const dispatch = useAppDispatch();
  const requestTDrop = useRequestTDrop();
  const lang = useLang();
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const videoCalls = useAppSelector((s) => s.phone.videoCalls.active);
  const blurFx = useBlurFx();
  const [moreOpen, setMoreOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const edge = useScrollEdge(contact.id);

  const cardBg = dark ? "#1f2228" : "#ffffff";
  const cardShadow = "0 calc(var(--u)*4) calc(var(--u)*12) rgba(0,0,0,0.04)";

  const toggleFavorite = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetchNui<ContactSaveResult>(
        "contactSave",
        { ...contact, favorite: !contact.favorite },
        {
          mockData: {
            ok: true,
            contact: { ...contact, favorite: !contact.favorite },
          },
          mockDelay: 150,
        },
      );
      if (res?.ok && res.contact) {
        dispatch(upsertContact(res.contact));
      } else {
        setError(lang(res?.error ?? "UI_CT_SAVE_FAILED"));
      }
    } finally {
      setBusy(false);
    }
  };

  const copyNumber = () => {
    copyText(contact.number);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };
  const shareContact = () =>
    requestTDrop({
      kind: "number",
      name: contact.name,
      number: contact.number,
    });

  const openMessage = () => {
    dispatch(openDraft({ app: "sms", address: contact.number }));
    dispatch(openApp(CHAT_SCREENS.sms));
  };

  const doDelete = async () => {
    setConfirmDelete(false);
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetchNui<{ ok?: boolean }>(
        "contactDelete",
        { id: contact.id },
        { mockData: MOCK_CONTACT_DELETE, mockDelay: 200 },
      );
      if (res?.ok) dispatch(removeContact(contact.id));
    } finally {
      setBusy(false);
    }
  };

  const actionCard = (
    icon: LucideIcon,
    label: string,
    opts?: { onPress?: () => void; muted?: boolean },
  ) => {
    const Icon = icon;
    return (
      <button
        onClick={opts?.onPress}
        disabled={opts?.muted}
        className="flex h-[calc(var(--u)*70)] flex-1 cursor-pointer flex-col items-center justify-center gap-[calc(var(--u)*2)] rounded-[calc(var(--u)*12)] transition duration-150 hover:brightness-105 active:scale-97 disabled:cursor-default disabled:opacity-60 disabled:hover:brightness-100"
        style={{ background: cardBg, boxShadow: cardShadow, color: t.text }}
      >
        <Icon
          className="w-[calc(var(--u)*22)]"
          fill="currentColor"
          strokeWidth={0}
        />
        <span
          className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]"
          style={{ color: opts?.muted ? t.muted : t.text }}
        >
          {label}
        </span>
      </button>
    );
  };

  const toolButton = (icon: React.ReactNode, onPress?: () => void) => (
    <button
      onClick={onPress}
      className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-60 active:scale-92"
      style={{ color: t.text }}
    >
      {icon}
    </button>
  );

  return (
    <div className="absolute inset-0" style={{ background: t.bg }}>
      {/* Inline title sits on the back button's centerline (button 60u + 44u tall) */}
      <ScrollEdgeHeader
        dimRef={edge.dimRef}
        titleRef={edge.titleRef}
        bg={t.bg}
        color={t.text}
        title={contact.name}
        titleTop={73}
      />
      <div className="absolute left-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20">
        <GlassButton
          variant={dark ? "glass" : "white"}
          onPress={() => dispatch(setContactDetail(null))}
        >
          <BackChevron />
        </GlassButton>
      </div>
      <div
        onScroll={edge.onScroll}
        className="absolute inset-x-0 top-0 bottom-0 overflow-y-auto px-[calc(var(--u)*16)] pb-[calc(var(--u)*120)] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex flex-col items-center pt-[calc(var(--u)*60)]">
          <Avatar
            src={contact.avatarUrl}
            name={contact.name}
            initialSize={32}
            className="size-[calc(var(--u)*68)]"
          />
          <p
            className="pt-[calc(var(--u)*16)] text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-medium"
            style={{ color: dark ? "#ffffff" : "#111111" }}
          >
            {contact.name}
          </p>
          {/* Number with copy / share right beside it — the two things people do with a number */}
          <div className="flex items-center gap-[calc(var(--u)*6)] pt-[calc(var(--u)*4)]">
            <span
              className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] tabular-nums"
              style={{ color: t.muted }}
            >
              {formatPhoneNumber(contact.number)}
            </span>
            <Tooltip
              label={copied ? lang("UI_COPIED") : lang("UI_CT_COPY_NUMBER")}
            >
              <button
                onClick={copyNumber}
                className="flex size-[calc(var(--u)*26)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-70 active:scale-90"
                style={{
                  background: cardBg,
                  color: copied ? "#34c759" : t.muted,
                }}
              >
                {copied ? (
                  <Check className="w-[calc(var(--u)*14)]" strokeWidth={2.4} />
                ) : (
                  <Copy className="w-[calc(var(--u)*13)]" strokeWidth={2} />
                )}
              </button>
            </Tooltip>
            <Tooltip label={lang("UI_CT_SHARE")}>
              <button
                onClick={shareContact}
                className="flex size-[calc(var(--u)*26)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-70 active:scale-90"
                style={{ background: cardBg, color: t.muted }}
              >
                <Share2 className="w-[calc(var(--u)*13)]" strokeWidth={2} />
              </button>
            </Tooltip>
          </div>
        </div>

        <div className="flex gap-[calc(var(--u)*8)] pt-[calc(var(--u)*20)]">
          {actionCard(Phone, lang("UI_CALL"), {
            onPress: () => void startCall(contact.number),
          })}
          {actionCard(MessageCircle, lang("UI_CT_ACT_MESSAGE"), {
            onPress: openMessage,
          })}
          {actionCard(
            Video,
            lang("UI_CT_ACT_VIDEO"),
            videoCalls
              ? { onPress: () => void startCall(contact.number, true) }
              : { muted: true },
          )}
        </div>

        <div className="flex items-center justify-between pt-[calc(var(--u)*20)] pb-[calc(var(--u)*12)]">
          <span
            className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]"
            style={{ color: t.text }}
          >
            {lang("UI_CT_CALL_LOGS")}
          </span>
          <button
            onClick={() => dispatch(setCallDetailNumber(contact.number))}
            className="cursor-pointer text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] transition duration-150 hover:opacity-60 active:opacity-40"
            style={{ color: t.text }}
          >
            {lang("UI_CT_VIEW_ALL")}
          </button>
        </div>
        <ContactLogCard number={contact.number} />

        <div className="flex items-center pt-[calc(var(--u)*20)] pb-[calc(var(--u)*12)]">
          <span
            className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]"
            style={{ color: t.text }}
          >
            {lang("UI_CT_RECORDINGS")}
          </span>
        </div>
        <ContactRecordingsCard number={contact.number} />
      </div>

      <TgiGlass
        blur={6}
        className={cn(
          "absolute inset-x-0 bottom-0 z-10 flex h-[calc(var(--u)*96)] items-center justify-center gap-[calc(var(--u)*16)] pb-[calc(var(--u)*24)]",
        )}
        style={{
          background: dark
            ? `rgba(31,34,40,${blurFx ? 0.7 : 0.97})`
            : `rgba(255,255,255,${blurFx ? 0.7 : 0.97})`,
        }}
      >
        {toolButton(
          contact.favorite ? (
            <Star
              className="w-[calc(var(--u)*23)] text-[#f6b100]"
              fill="currentColor"
              strokeWidth={0}
            />
          ) : (
            <Star className="w-[calc(var(--u)*23)]" strokeWidth={1.8} />
          ),
          toggleFavorite,
        )}
        {toolButton(
          <PenLine className="w-[calc(var(--u)*22)]" strokeWidth={1.8} />,
          () => dispatch(setContactEditor(contact.id)),
        )}
        {toolButton(
          <Share2 className="w-[calc(var(--u)*22)]" strokeWidth={1.8} />,
          shareContact,
        )}
        {toolButton(
          <MoreVertical className="w-[calc(var(--u)*23)]" strokeWidth={2} />,
          () => setMoreOpen(true),
        )}
      </TgiGlass>

      <ContactMorePopover
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        contact={contact}
        onDelete={() => setConfirmDelete(true)}
      />

      <Dialog
        open={error !== null}
        title={lang("UI_CT_TITLE")}
        message={error ?? ""}
        onClose={() => setError(null)}
        actions={[
          { label: lang("UI_OK"), onPress: () => setError(null), bold: true },
        ]}
      />
      <Dialog
        open={confirmDelete}
        title={lang("UI_CT_DELETE_CONFIRM_TITLE")}
        message={lang("UI_CT_DELETE_CONFIRM_DESC")}
        onClose={() => setConfirmDelete(false)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setConfirmDelete(false) },
          {
            label: lang("UI_DELETE"),
            onPress: doDelete,
            danger: true,
            bold: true,
          },
        ]}
      />
    </div>
  );
}
