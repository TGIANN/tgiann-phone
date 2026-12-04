import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MailPlus } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import { SOCIAL_TABBAR_H } from "@/components/social/SocialTabBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import NewMessageSheet from "@/components/apps/kiwitter/NewMessageSheet";

/** Messages tab FAB (takes the compose FAB's place): opens the new message picker. */
export default function NewMessageFab({ visible }: { visible: boolean }) {
  const anim = useAnim();
  const lang = useLang();
  const t = useSocialTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <AnimatePresence initial={false}>
        {visible && (
          <motion.div
            key="dm-fab"
            {...anim.socialFab}
            className="absolute right-[calc(var(--u)*16)] z-10"
            style={{ bottom: `calc(var(--u) * ${SOCIAL_TABBAR_H + 16})` }}
          >
            <Tooltip label={lang("UI_SOCIAL_NEW_MESSAGE")} side="left">
              <button
                type="button"
                aria-label={lang("UI_SOCIAL_NEW_MESSAGE")}
                onClick={() => setOpen(true)}
                className="flex size-[calc(var(--u)*54)] cursor-pointer items-center justify-center rounded-full text-white shadow-[0_calc(var(--u)*6)_calc(var(--u)*18)_rgba(0,0,0,0.3)] transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-90 active:scale-94"
                style={{ background: t.accent }}
              >
                <MailPlus
                  className="size-[calc(var(--u)*24)]"
                  strokeWidth={2.1}
                />
              </button>
            </Tooltip>
          </motion.div>
        )}
      </AnimatePresence>
      <NewMessageSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
