import { AnimatePresence, motion } from "motion/react";
import type { SocialProfileSummary } from "@/types/social";
import Avatar from "@/components/Avatar";
import { useAnim } from "@/lib/anim";
import { useSocialTheme } from "@/components/social/socialTheme";
import NameBadge from "@/components/social/NameBadge";

interface MentionPopoverProps {
  items: SocialProfileSummary[];
  /** Keyboard-highlighted row. */
  active: number;
  onPick: (profile: SocialProfileSummary) => void;
  onHover: (index: number) => void;
}

/** Mention suggestions under the text being typed (4 rows at most, no scrolling). */
export default function MentionPopover({ items, active, onPick, onHover }: MentionPopoverProps) {
  const t = useSocialTheme();
  const anim = useAnim();
  return (
    <AnimatePresence>
      {items.length > 0 && (
        <motion.div
          key="mentions"
          {...anim.menuPop}
          className="absolute top-[calc(var(--u)*44)] right-[calc(var(--u)*10)] left-[calc(var(--u)*46)] z-20 overflow-hidden rounded-[calc(var(--u)*14)] py-[calc(var(--u)*4)]"
          style={{ background: t.card, border: `1px solid ${t.divider}`, boxShadow: "0 calc(var(--u) * 10) calc(var(--u) * 30) rgba(0,0,0,0.35)", transformOrigin: "top left" }}
        >
          {items.map((profile, i) => (
            <button
              key={profile.id}
              type="button"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => onPick(profile)}
              onPointerEnter={() => onHover(i)}
              className="flex h-[calc(var(--u)*44)] w-full cursor-pointer items-center gap-[calc(var(--u)*10)] px-[calc(var(--u)*10)] text-left transition-colors duration-100"
              style={{ background: i === active ? t.input : "transparent" }}
            >
              <Avatar src={profile.avatarUrl} name={profile.displayName} initialSize={12} className="size-[calc(var(--u)*30)] shrink-0" />
              <span className="flex min-w-0 flex-col">
                <NameBadge profile={profile} size={14} />
                <span className="truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
                  @{profile.handle}
                </span>
              </span>
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
