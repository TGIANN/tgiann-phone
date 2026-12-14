import { useAppDispatch } from "@/app/hooks";
import { setFullscreenItems } from "@/store/gallerySlice";
import { useLang } from "@/hooks/useLang";
import RemoteImage from "@/components/RemoteImage";
import { useMailTheme } from "@/components/apps/mail/mailTheme";

/** Attached photos as a square grid; any tile opens the phone's media viewer at that photo. */
export default function MailAttachments({ urls, mailId, time }: { urls: string[]; mailId: number; time: number }) {
  const t = useMailTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  if (urls.length === 0) return null;

  const open = (index: number) =>
    dispatch(setFullscreenItems({ items: urls.map((url, i) => ({ id: -(mailId * 100 + i + 1), url, type: "image", createdAt: time })), index }));

  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)]">
      <p className="text-[calc(var(--u)*13)] leading-none font-semibold tracking-[0.02em] uppercase" style={{ color: t.muted }}>
        {lang("UI_MAIL_ATTACHMENTS", urls.length)}
      </p>
      <div className="grid grid-cols-3 gap-[calc(var(--u)*6)]">
        {urls.map((url, i) => (
          <button
            key={`${i}:${url}`}
            type="button"
            aria-label={lang("UI_MAIL_OPEN_ATTACHMENT", i + 1)}
            onClick={() => open(i)}
            className="relative aspect-square cursor-pointer overflow-hidden rounded-[calc(var(--u)*12)] outline-none transition duration-150 hover:opacity-90 active:scale-97"
            style={{ background: t.field, outlineColor: t.accent }}
          >
            <RemoteImage personal src={url} className="size-full object-cover" iconSize={20} />
          </button>
        ))}
      </div>
    </div>
  );
}
