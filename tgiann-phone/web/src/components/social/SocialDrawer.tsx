import { useRef, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, type PanInfo } from "motion/react";
import { X, type LucideIcon } from "lucide-react";
import type { SocialProfile } from "@/types/social";
import Avatar from "@/components/Avatar";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { formatCount } from "@/lib/format";
import { useSocialTheme } from "@/components/social/socialTheme";
import IconButton from "@/components/common/IconButton";
import NameBadge from "@/components/social/NameBadge";
import { rubberBand } from "@/lib/rubberBand";
import { uPx } from "@/lib/phoneUnits";

export const SOCIAL_DRAWER_W = 306;
const CLOSE_OFFSET = -80;
const CLOSE_VELOCITY = -500;

export interface SocialDrawerItem {
  id: string;
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  badge?: boolean;
}

interface SocialDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: SocialProfile | null;
  items: SocialDrawerItem[];
  /** Pinned under the list (New post button). */
  footer?: ReactNode;
  onProfile?: () => void;
  onFollowers?: () => void;
  onFollowing?: () => void;
}

/** Left side drawer over a scrim: own profile summary, menu rows, footer. Drag it left or tap the scrim to close. */
export default function SocialDrawer({ open, onClose, profile, items, footer, onProfile, onFollowers, onFollowing }: SocialDrawerProps) {
  const t = useSocialTheme();
  const anim = useAnim();
  const lang = useLang();
  const x = useMotionValue<number | string>(0);
  const panFrom = useRef(0);
  const onPanStart = () => {
    const from = x.get();
    x.stop();
    panFrom.current = typeof from === "number" ? from : (parseFloat(from) / 100) * SOCIAL_DRAWER_W * uPx();
  };
  const onPanEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < CLOSE_OFFSET || info.velocity.x < CLOSE_VELOCITY) onClose();
    else animate(x, 0, anim.dragRelease(info.velocity.x, anim.socialDrawerDrag));
  };
  const count = (value: number, label: string, onPress?: () => void) => (
    <button type="button" onClick={onPress} disabled={!onPress} className="flex cursor-pointer items-baseline gap-[calc(var(--u)*4)] text-[calc(var(--u)*15)] hover:underline disabled:cursor-default" style={{ color: t.muted }}>
      <span className="font-bold tabular-nums" style={{ color: t.text }}>
        {formatCount(value)}
      </span>
      {label}
    </button>
  );

  return (
    <AnimatePresence>
      {open && (
        <div key="drawer" className="absolute inset-0 z-30">
          <motion.div {...anim.scrim} className="absolute inset-0" style={{ background: "rgba(0,0,0,0.5)" }} onClick={onClose} />
          <motion.aside
            {...anim.socialDrawer}
            onPanStart={onPanStart}
            onPan={(_, info) => x.set(rubberBand(panFrom.current + info.offset.x, 0, 0, 1, 0))}
            onPanEnd={onPanEnd}
            className="absolute inset-y-0 left-0 flex flex-col pt-[calc(var(--u)*62)] pb-[calc(var(--u)*30)]"
            style={{ x, touchAction: "pan-y", width: `calc(var(--u) * ${SOCIAL_DRAWER_W})`, background: t.bg }}
          >
            <div className="px-[calc(var(--u)*20)]">
              <IconButton label={lang("UI_CANCEL")} size={34} bg={t.input} color={t.text} onClick={onClose}>
                <X className="size-[calc(var(--u)*20)]" strokeWidth={2.4} />
              </IconButton>
            </div>
            {profile && (
              <div className="flex flex-col gap-[calc(var(--u)*12)] px-[calc(var(--u)*20)] pt-[calc(var(--u)*20)] pb-[calc(var(--u)*16)]">
                <button type="button" onClick={onProfile} className="flex min-w-0 cursor-pointer items-center gap-[calc(var(--u)*8)] text-left transition-opacity duration-150 hover:opacity-85 active:opacity-70">
                  <Avatar src={profile.avatarUrl} name={profile.displayName} initialSize={16} className="size-[calc(var(--u)*40)] shrink-0" />
                  <span className="flex min-w-0 flex-col">
                    <NameBadge profile={profile} size={18} />
                    <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
                      @{profile.handle}
                    </span>
                  </span>
                </button>
                <div className="flex items-center gap-[calc(var(--u)*16)]">
                  {count(profile.followingCount, lang("UI_SOCIAL_FOLLOWING_COUNT"), onFollowing)}
                  {count(profile.followersCount, lang("UI_SOCIAL_FOLLOWERS"), onFollowers)}
                </div>
              </div>
            )}
            <div className="h-px w-full" style={{ background: t.divider }} />
            <nav className="flex min-h-0 flex-1 flex-col gap-[calc(var(--u)*2)] px-[calc(var(--u)*8)] pt-[calc(var(--u)*12)]">
              {items.map(({ id, icon: Icon, label, onPress, badge }) => (
                <button
                  key={id}
                  type="button"
                  onClick={onPress}
                  className="flex h-[calc(var(--u)*50)] cursor-pointer items-center gap-[calc(var(--u)*16)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*12)] text-[calc(var(--u)*18)] font-medium transition-[color,background-color,transform,translate,scale,rotate] duration-150 hover:bg-[var(--social-hover)] active:scale-98"
                  style={{ color: t.body, "--social-hover": t.hover } as CSSProperties}
                >
                  <span className="relative flex">
                    <Icon className="size-[calc(var(--u)*22)]" strokeWidth={2} style={{ color: t.text }} />
                    {badge && <span className="absolute -top-[calc(var(--u)*1)] -right-[calc(var(--u)*1)] size-[calc(var(--u)*8)] rounded-full" style={{ background: t.danger, boxShadow: `0 0 0 calc(var(--u) * 2) ${t.bg}` }} />}
                  </span>
                  {label}
                </button>
              ))}
            </nav>
            {footer && <div className="px-[calc(var(--u)*20)]">{footer}</div>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
