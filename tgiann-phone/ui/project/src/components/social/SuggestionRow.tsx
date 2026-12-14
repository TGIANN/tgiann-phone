import type { SocialProfileSummary } from "@/types/social";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialActions } from "@/components/social/useSocialActions";
import { useFollowFlag, useOwnProfileId } from "@/components/social/useFollowFlag";
import ProfileRow from "@/components/social/ProfileRow";
import FollowButton from "@/components/social/FollowButton";

export const ROW_FOLLOW_PILL = "h-[calc(var(--u)*32)] min-w-[calc(var(--u)*86)] px-[calc(var(--u)*14)] text-[calc(var(--u)*14)]";

interface SuggestionRowProps {
  profile: SocialProfileSummary;
  /** Default: optimistic `followItem`. */
  onFollow?: (following: boolean) => void;
  /** Default: the adapter's `onOpenProfile`. */
  onOpen?: () => void;
}

/** "Who to follow" row: profile summary + follow pill (state from the store's follow flags). */
export default function SuggestionRow({ profile, onFollow, onOpen }: SuggestionRowProps) {
  const { onOpenProfile } = useSocial();
  const actions = useSocialActions();
  const following = useFollowFlag(profile.id);
  const own = useOwnProfileId() === profile.id;
  return (
    <ProfileRow
      profile={profile}
      onOpen={onOpen ?? (() => onOpenProfile(profile.id))}
      right={!own && <FollowButton following={following} className={ROW_FOLLOW_PILL} onPress={() => (onFollow ? onFollow(following) : void actions.followItem(profile.id, !following))} />}
    />
  );
}
