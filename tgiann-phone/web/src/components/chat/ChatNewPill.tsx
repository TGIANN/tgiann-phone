import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { useChatTheme } from "@/components/chat/useChatTheme";

/** Floating "jump to latest" button while scrolled up; counts incoming messages that arrived meanwhile. */
export default function ChatNewPill({ visible, unseen, onPress }: { visible: boolean; unseen: number; onPress: () => void }) {
  const anim = useAnim();
  const lang = useLang();
  const { colors, input } = useChatTheme();
  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div key="new-pill" {...anim.socialPill} className="absolute right-[calc(var(--u)*16)] z-10 origin-bottom-right" style={{ bottom: `calc(var(--u) * ${input.barHeight + 12})` }}>
          <button
            onClick={onPress}
            className={cn(
              "flex h-[calc(var(--u)*36)] cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-full px-[calc(var(--u)*12)] shadow-[0_calc(var(--u)*4)_calc(var(--u)*14)_rgba(0,0,0,0.2)] transition duration-150 hover:brightness-110 active:scale-95",
              unseen > 0 ? "text-white" : "text-current"
            )}
            style={unseen > 0 ? { background: colors.accent, color: colors.unreadText } : { background: colors.card, color: colors.text }}
          >
            {unseen > 0 && <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] font-medium">{unseen === 1 ? lang("UI_MSG_NEW_ONE") : lang("UI_MSG_NEW_MANY", unseen)}</span>}
            <ChevronDown className="w-[calc(var(--u)*18)]" strokeWidth={2.2} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
