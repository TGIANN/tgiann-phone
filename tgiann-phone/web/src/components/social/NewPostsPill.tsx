import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";

interface NewPostsPillProps {
  count: number;
  onPress: () => void;
  /** Distance from the top of the feed area in u (the feed's `paddingStart`). */
  top?: number;
}

/** Floating "Show N new posts" pill over the feed; pops in while there is something to show. */
export default function NewPostsPill({ count, onPress, top = 0 }: NewPostsPillProps) {
  const anim = useAnim();
  const lang = useLang();
  const t = useSocialTheme();
  return (
    <div className="pointer-events-none absolute inset-x-0 z-20 flex justify-center" style={{ top: `calc(var(--u) * ${top + 10})` }}>
      <AnimatePresence initial={false}>
        {count > 0 && (
          <motion.button
            key="pill"
            type="button"
            {...anim.socialPill}
            onClick={onPress}
            className="pointer-events-auto flex h-[calc(var(--u)*36)] cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-full pr-[calc(var(--u)*16)] pl-[calc(var(--u)*12)] text-[calc(var(--u)*14)] font-semibold text-white shadow-[0_calc(var(--u)*6)_calc(var(--u)*18)_rgba(0,0,0,0.3)] transition-[filter] duration-150 hover:brightness-110 active:brightness-95"
            style={{ background: t.accent }}
          >
            <ArrowUp className="size-[calc(var(--u)*16)]" strokeWidth={2.6} />
            {count === 1 ? lang("UI_SOCIAL_NEW_POST_ONE") : lang("UI_SOCIAL_NEW_POSTS", count)}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
