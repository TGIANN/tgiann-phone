import { useState } from "react";
import { Check } from "lucide-react";
import { motion } from "motion/react";
import RollingNumber from "@/components/common/RollingNumber";
import type { SocialPoll, SocialPost } from "@/types/social";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import { useSocialActions } from "@/components/social/useSocialActions";

/** Remaining time as "45m" / "5h" / "3d". */
function timeLeft(endsAt: number): string {
  const min = Math.max(1, Math.ceil((endsAt - Date.now()) / 60000));
  if (min < 60) return `${min}m`;
  const hours = Math.floor(min / 60);
  return hours < 24 ? `${hours}h` : `${Math.floor(hours / 24)}d`;
}

const isEnded = (poll: SocialPoll) => poll.ended || poll.endsAt <= Date.now();

/** Poll under a post body: outlined choices until the viewer votes (or it ends), then result bars with rolling percentages. */
export default function PollCard({ post, poll }: { post: SocialPost; poll: SocialPoll }) {
  const t = useSocialTheme();
  const anim = useAnim();
  const lang = useLang();
  const { vote } = useSocialActions();
  const ended = isEnded(poll);
  const myVote = poll.myVote ?? null;
  const results = ended || myVote !== null;
  // Rows recycled by the feed's virtual list remount: bars already showing at mount must not grow again
  const [resultsAtMount] = useState(results);
  const top = Math.max(0, ...poll.options.map((o) => o.votes));

  return (
    <div className="flex flex-col gap-[calc(var(--u)*6)]" onClick={(e) => e.stopPropagation()}>
      {poll.options.map((option, i) => {
        const pct = poll.total > 0 ? Math.round((option.votes / poll.total) * 100) : 0;
        if (!results) {
          return (
            <button
              key={i}
              type="button"
              onClick={() => void vote(post, i)}
              className="h-[calc(var(--u)*34)] w-full cursor-pointer truncate rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*14)] font-semibold transition duration-150 hover:bg-[var(--poll-hover)] active:scale-98"
              style={{ border: `1px solid ${t.accent}`, color: t.accent, "--poll-hover": t.hover } as React.CSSProperties}
            >
              {option.text}
            </button>
          );
        }
        const mine = myVote === i;
        const lead = option.votes === top && top > 0;
        return (
          <div key={i} className="relative flex h-[calc(var(--u)*32)] items-center overflow-hidden rounded-[calc(var(--u)*8)] [clip-path:inset(0_round_calc(var(--u)*8))]">
            <motion.span
              {...anim.socialPollBar}
              initial={resultsAtMount ? false : anim.socialPollBar.initial}
              animate={{ x: `${pct - 100}%` }}
              className="absolute inset-0 rounded-[calc(var(--u)*8)]"
              style={{ background: mine ? t.accent : t.chip, opacity: mine ? 0.45 : 1 }}
            />
            <span className="relative flex min-w-0 flex-1 items-center gap-[calc(var(--u)*6)] px-[calc(var(--u)*10)] text-[calc(var(--u)*14)]" style={{ color: t.text, fontWeight: lead || mine ? 700 : 500 }}>
              <span className="truncate">{option.text}</span>
              {mine && <Check className="size-[calc(var(--u)*15)] shrink-0" strokeWidth={2.6} />}
            </span>
            <RollingNumber value={pct} suffix="%" transition={anim.socialThumb.transition} className="relative pr-[calc(var(--u)*10)] text-[calc(var(--u)*14)] tabular-nums" style={{ color: t.text, fontWeight: lead ? 700 : 500 }} />
          </div>
        );
      })}
      <span className="pt-[calc(var(--u)*2)] text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
        {poll.total === 1 ? lang("UI_SOCIAL_POLL_VOTE_ONE") : lang("UI_SOCIAL_POLL_VOTES", poll.total)} · {ended ? lang("UI_SOCIAL_POLL_FINAL") : lang("UI_SOCIAL_POLL_LEFT", timeLeft(poll.endsAt))}
      </span>
    </div>
  );
}
