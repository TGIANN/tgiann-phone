import { useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Image, Link, Trash2, type LucideIcon } from "lucide-react";
import { faFaceSmile, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { FaIcon } from "@/components/ui/FaIcon";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { captureAvatar, saveAvatar } from "@/components/apps/settings/avatar/saveAvatar";
import AvatarUrlDialog from "@/components/apps/settings/avatar/AvatarUrlDialog";
import MediaPickerSheet from "@/components/MediaPickerSheet";
import Sheet from "@/components/Sheet";

interface AvatarActionSheetProps {
  open: boolean;
  onClose: () => void;
  /** Shown on the initial fallback while previewing a link. */
  name: string;
  /** Another picture than the account photo (a contact's custom photo). */
  target?: AvatarSheetTarget;
}

export interface AvatarSheetTarget {
  current: string;
  onPick: (url: string) => void;
  onCamera: () => void;
  removeLabel: string;
}

interface ActionRow {
  icon: LucideIcon | IconDefinition;
  label: string;
  onPress: () => void;
  danger?: boolean;
}

const DANGER = "#ff3b30";
const ACCENT = "#0089ff";

/** action sheet for the account photo (or a target's): camera, gallery, link or remove. Every pick lands at once. */
export default function AvatarActionSheet({ open, onClose, name, target }: AvatarActionSheetProps) {
  const lang = useLang();
  const t = useSettingsTheme();
  const dispatch = useAppDispatch();
  const accountAvatar = useAppSelector((s) => s.settings.avatarUrl);
  const tgiAvatar = useAppSelector((s) => s.settings.tgiAvatar);
  const avatarUrl = target ? target.current : accountAvatar;
  const pick = target?.onPick ?? saveAvatar;
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const root = typeof document === "undefined" ? null : document.querySelector<HTMLElement>(".phone-screen");

  const rows: ActionRow[] = [
    { icon: Camera, label: lang("UI_AVATAR_TAKE_PHOTO"), onPress: target?.onCamera ?? captureAvatar },
    { icon: Image, label: lang("UI_AVATAR_FROM_GALLERY"), onPress: () => setGalleryOpen(true) },
    { icon: Link, label: lang("UI_AVATAR_FROM_URL"), onPress: () => setUrlOpen(true) },
  ];
  // The account photo can be the saved TGI Avatar; without one the editor opens
  if (!target) rows.push({ icon: faFaceSmile, label: lang(tgiAvatar ? "UI_TGI_AVATAR_USE" : "UI_TGI_AVATAR_CREATE"), onPress: () => (tgiAvatar ? saveAvatar(tgiAvatar) : dispatch(pushSettingsPage("tgiAvatar"))) });
  if (avatarUrl) rows.push({ icon: Trash2, label: target?.removeLabel ?? lang("UI_SETTINGS_AVATAR_REMOVE"), onPress: () => pick(""), danger: true });

  const urlDialog = (
    <AvatarUrlDialog
      open={urlOpen}
      name={name}
      initialUrl={avatarUrl}
      onClose={() => setUrlOpen(false)}
      onSave={(url) => {
        setUrlOpen(false);
        pick(url);
      }}
    />
  );

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        scrim={0.45}
        background="transparent"
        className="flex flex-col gap-[calc(var(--u)*8)] rounded-none p-[calc(var(--u)*12)] pb-[calc(var(--u)*28)]"
      >
        <div className="overflow-hidden rounded-[calc(var(--u)*14)]" style={{ background: t.card }}>
          {rows.map(({ icon: Icon, label, onPress, danger }, i) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                onClose();
                onPress();
              }}
              className="flex h-[calc(var(--u)*54)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*18)] outline-none transition duration-150 hover:bg-[rgba(127,127,127,0.08)] active:opacity-60"
              style={{ color: danger ? DANGER : t.text, borderTop: i > 0 ? `1px solid ${t.divider}` : undefined }}
            >
              {"iconName" in Icon ? <FaIcon icon={Icon} className="size-[calc(var(--u)*19)] shrink-0" /> : <Icon className="size-[calc(var(--u)*20)] shrink-0" strokeWidth={2} />}
              <span className="truncate text-[calc(var(--u)*16)] font-medium">{label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-[calc(var(--u)*54)] w-full cursor-pointer rounded-[calc(var(--u)*14)] text-[calc(var(--u)*16)] font-semibold outline-none transition duration-150 hover:opacity-90 focus-visible:opacity-80 active:opacity-60"
          style={{ background: t.card, color: ACCENT }}
        >
          {lang("UI_CANCEL")}
        </button>
      </Sheet>
      <MediaPickerSheet
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        max={1}
        onDone={(urls) => {
          setGalleryOpen(false);
          if (urls[0]) pick(urls[0]);
        }}
      />
      {root ? createPortal(urlDialog, root) : urlDialog}
    </>
  );
}
