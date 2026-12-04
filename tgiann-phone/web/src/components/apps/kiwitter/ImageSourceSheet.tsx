import { useState } from "react";
import { Camera, Image, Link, type LucideIcon } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import Sheet from "@/components/Sheet";
import Dialog from "@/components/Dialog";
import MediaPickerSheet from "@/components/MediaPickerSheet";
import { useSocialTheme } from "@/components/social/socialTheme";

interface ImageSourceSheetProps {
  open: boolean;
  onClose: () => void;
  /** Gallery pick or typed link (already checked against the blacklist). */
  onPick: (url: string) => void;
  onCamera: () => void;
}

/** Camera / gallery / link action sheet for the avatar and banner rows. */
export default function ImageSourceSheet({
  open,
  onClose,
  onPick,
  onCamera,
}: ImageSourceSheetProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const blacklist = useAppSelector((s) => s.phone.avatarUrlBlacklist);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [blocked, setBlocked] = useState(false);
  const urlRef = useSheetFocus<HTMLInputElement>(urlOpen, 200);

  const confirmUrl = () => {
    const value = url.trim();
    if (!/^https?:\/\//i.test(value)) return;
    const lower = value.toLowerCase();
    if (
      blacklist.some((entry) => entry && lower.includes(entry.toLowerCase()))
    ) {
      setBlocked(true);
      return;
    }
    setUrlOpen(false);
    onPick(value);
  };

  const rows: { icon: LucideIcon; label: string; onPress: () => void }[] = [
    {
      icon: Camera,
      label: lang("UI_SOCIAL_COMPOSE_CAMERA"),
      onPress: onCamera,
    },
    {
      icon: Image,
      label: lang("UI_SOCIAL_COMPOSE_GALLERY"),
      onPress: () => setGalleryOpen(true),
    },
    {
      icon: Link,
      label: lang("UI_SOCIAL_IMAGE_URL"),
      onPress: () => (setUrl(""), setBlocked(false), setUrlOpen(true)),
    },
  ];

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        theme="kiwitter"
        scrim={0.45}
        background="transparent"
        className="flex flex-col gap-[calc(var(--u)*8)] rounded-none p-[calc(var(--u)*12)] pb-[calc(var(--u)*28)]"
      >
        <div
          className="overflow-hidden rounded-[calc(var(--u)*20)]"
          style={{ background: t.card }}
        >
          {rows.map(({ icon: Icon, label, onPress }, i) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                onClose();
                onPress();
              }}
              className="flex h-[calc(var(--u)*54)] w-full cursor-pointer items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*18)] transition duration-150 hover:bg-[rgba(127,127,127,0.08)] active:opacity-60"
              style={{
                color: t.text,
                borderTop: i > 0 ? `1px solid ${t.divider}` : undefined,
              }}
            >
              <Icon className="size-[calc(var(--u)*20)]" strokeWidth={2} />
              <span className="text-[calc(var(--u)*16)] font-medium">
                {label}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-[calc(var(--u)*54)] w-full cursor-pointer rounded-[calc(var(--u)*20)] text-[calc(var(--u)*16)] font-semibold transition duration-150 hover:opacity-90 active:opacity-60"
          style={{ background: t.card, color: t.accent }}
        >
          {lang("UI_CANCEL")}
        </button>
      </Sheet>
      <MediaPickerSheet
        open={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        max={1}
        theme="kiwitter"
        onDone={(urls) => (setGalleryOpen(false), urls[0] && onPick(urls[0]))}
      />
      <Dialog
        open={urlOpen}
        theme="kiwitter"
        title={lang("UI_SOCIAL_IMAGE_URL")}
        onClose={() => setUrlOpen(false)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setUrlOpen(false) },
          {
            label: lang("UI_SOCIAL_SAVE"),
            onPress: confirmUrl,
            bold: true,
            disabled: !/^https?:\/\/\S+$/i.test(url.trim()),
          },
        ]}
      >
        <input
          ref={urlRef}
          value={url}
          onChange={(e) => (setUrl(e.target.value), setBlocked(false))}
          onKeyDown={(e) => e.key === "Enter" && confirmUrl()}
          maxLength={255}
          placeholder="https://"
          className="w-full rounded-[calc(var(--u)*10)] px-[calc(var(--u)*10)] py-[calc(var(--u)*8)] text-[calc(var(--u)*13)] font-medium outline-none placeholder:opacity-40"
          style={{ background: t.input, color: blocked ? t.danger : t.text }}
        />
        {blocked && (
          <p className="text-[calc(var(--u)*12)]" style={{ color: t.danger }}>
            {lang("UI_SOCIAL_MSG_IMAGE_BLOCKED")}
          </p>
        )}
      </Dialog>
    </>
  );
}
