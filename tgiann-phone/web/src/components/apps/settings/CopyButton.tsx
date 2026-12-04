import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { copyText } from "@/lib/clipboard";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import Tooltip from "@/components/Tooltip";

/** Round copy control for settings info rows; flips to a green check for 1.5 s. */
export default function CopyButton({ text }: { text: string }) {
  const t = useSettingsTheme();
  const anim = useAnim();
  const lang = useLang();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(id);
  }, [copied]);

  const onCopy = () => {
    copyText(text);
    setCopied(true);
  };

  return (
    <Tooltip label={lang("UI_MSG_COPY")} className="inline-flex shrink-0">
      <button
        onClick={onCopy}
        aria-label={lang("UI_MSG_COPY")}
        className="flex size-[calc(var(--u)*26)] cursor-pointer items-center justify-center rounded-full outline-none transition duration-150 hover:opacity-80 active:opacity-60"
        style={{ background: t.bg, color: copied ? "#34c759" : t.text }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {copied ? (
            <motion.span key="check" {...anim.bankValue} className="flex">
              <Check className="size-[calc(var(--u)*13)]" strokeWidth={2.6} />
            </motion.span>
          ) : (
            <motion.span key="copy" {...anim.bankValue} className="flex">
              <Copy className="size-[calc(var(--u)*12)]" strokeWidth={2.2} />
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </Tooltip>
  );
}
