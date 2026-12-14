import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { clearInviteNotice } from "@/store/activeCallSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useDisplayName } from "@/hooks/useContactName";

const NOTICE_MS = 4000;
const NOTICE_KEY = { declined: "UI_CALL_INVITE_DECLINED", missed: "UI_CALL_INVITE_NO_ANSWER", left: "UI_CALL_LEFT" } as const;

/** "Alex left the call" / "Alex didn't answer": someone left or a group call invite was declined or rang out. */
export default function CallInviteNotice() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const notice = useAppSelector((s) => s.activeCall.inviteNotice);
  const name = useDisplayName(notice?.number);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => dispatch(clearInviteNotice(notice.at)), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice, dispatch]);

  return (
    <AnimatePresence>
      {notice && (
        <motion.p key={notice.at} {...anim.fade} className="text-center text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] text-[#ff9f0a]">
          {lang(NOTICE_KEY[notice.reason], name)}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
