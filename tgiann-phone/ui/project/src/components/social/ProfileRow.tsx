import type { CSSProperties, ReactNode } from "react";
import type { SocialProfileSummary } from "@/types/social";
import Avatar from "@/components/Avatar";
import { useSocialTheme } from "@/components/social/socialTheme";
import NameBadge from "@/components/social/NameBadge";

interface ProfileRowProps {
  profile: SocialProfileSummary;
  onOpen: () => void;
  /** Right side control (follow pill, unblock...). */
  right?: ReactNode;
}

/** Avatar + name + @handle row; the whole row opens the profile, the right slot keeps its own clicks. */
export default function ProfileRow({ profile, onOpen, right }: ProfileRowProps) {
  const t = useSocialTheme();
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => e.key === "Enter" && onOpen()}
      className="flex cursor-pointer items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*20)] py-[calc(var(--u)*12)] transition-[color,background-color,opacity] duration-150 outline-none hover:bg-[var(--social-hover)] active:opacity-80"
      style={{ "--social-hover": t.hover } as CSSProperties}
    >
      <Avatar src={profile.avatarUrl} name={profile.displayName} initialSize={17} className="size-[calc(var(--u)*44)] shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col">
        <NameBadge profile={profile} size={16} />
        <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
          @{profile.handle}
        </span>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
