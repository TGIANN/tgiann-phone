import { AnimatePresence, motion } from "motion/react";
import { ImagePlus, X } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import RemoteImage from "@/components/RemoteImage";
import Tooltip from "@/components/Tooltip";
import { useMailTheme } from "@/components/apps/mail/mailTheme";

interface ComposeBottomBarProps {
  attachments: string[];
  max: number;
  length: number;
  maxLength: number;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

/** Attached photos (remove on each), the gallery button while there is room, and the length counter near the limit. */
export default function ComposeBottomBar({ attachments, max, length, maxLength, onAdd, onRemove }: ComposeBottomBarProps) {
  const t = useMailTheme();
  const lang = useLang();
  const anim = useAnim();
  const full = attachments.length >= max;
  const nearLimit = length > maxLength * 0.8;

  return (
    <div className="flex shrink-0 items-center gap-[calc(var(--u)*8)] px-[calc(var(--u)*16)] pt-[calc(var(--u)*10)] pb-[calc(var(--u)*34)]" style={{ borderTop: `1px solid ${t.divider}` }}>
      <AnimatePresence initial={false}>
        {attachments.map((url, i) => (
          <motion.div key={`${i}:${url}`} {...anim.mailThumb} className="relative size-[calc(var(--u)*52)] shrink-0 rounded-[calc(var(--u)*12)]" style={{ background: t.field }}>
            <RemoteImage personal src={url} className="size-full rounded-[calc(var(--u)*12)] object-cover" iconSize={16} />
            <Tooltip label={lang("UI_MAIL_REMOVE_ATTACHMENT")} side="top" className="absolute -top-[calc(var(--u)*6)] -right-[calc(var(--u)*6)] inline-flex">
              <button
                type="button"
                aria-label={lang("UI_MAIL_REMOVE_ATTACHMENT")}
                onClick={() => onRemove(i)}
                className="flex size-[calc(var(--u)*22)] cursor-pointer items-center justify-center rounded-full outline-none transition duration-150 hover:opacity-85 active:scale-90"
                style={{ background: t.text, color: t.sheet, outlineColor: t.accent }}
              >
                <X className="size-[calc(var(--u)*12)]" strokeWidth={3} />
              </button>
            </Tooltip>
          </motion.div>
        ))}
      </AnimatePresence>
      {!full && (
        <Tooltip label={lang("UI_MAIL_ADD_PHOTOS", max - attachments.length)} side="top" className="inline-flex shrink-0">
          <button
            type="button"
            aria-label={lang("UI_MAIL_ADD_PHOTOS", max - attachments.length)}
            onClick={onAdd}
            className="flex size-[calc(var(--u)*52)] cursor-pointer items-center justify-center rounded-[calc(var(--u)*12)] outline-none transition duration-150 hover:opacity-80 active:scale-95"
            style={{ background: t.field, color: t.accent, outlineColor: t.accent }}
          >
            <ImagePlus className="size-[calc(var(--u)*22)]" strokeWidth={1.8} />
          </button>
        </Tooltip>
      )}
      <span className="ml-auto shrink-0 text-[calc(var(--u)*12)] tabular-nums transition-opacity duration-150" style={{ color: length >= maxLength ? t.danger : t.muted, opacity: nearLimit ? 1 : 0 }}>
        {length}/{maxLength}
      </span>
    </div>
  );
}
