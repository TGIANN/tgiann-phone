import type { SocialFollowItem } from "@/types/social";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialActions } from "@/components/social/useSocialActions";
import { useFollowFlag, useOwnProfileId } from "@/components/social/useFollowFlag";
import ProfileRow from "@/components/social/ProfileRow";
import FollowButton from "@/components/social/FollowButton";
import { ROW_FOLLOW_PILL } from "@/components/social/SuggestionRow";

interface FollowRowProps {
  item: SocialFollowItem;
  /** Default: optimistic `followItem`. */
  onFollow?: (following: boolean) => void;
  onOpen?: () => void;
}

/** Follower / following list row; the pill hides on the viewer's own row. */
export default function FollowRow({ item, onFollow, onOpen }: FollowRowProps) {
  const { onOpenProfile } = useSocial();
  const actions = useSocialActions();
  const following = useFollowFlag(item.id, item.following);
  const own = useOwnProfileId() === item.id;
  return (
    <ProfileRow
      profile={item}
      onOpen={onOpen ?? (() => onOpenProfile(item.id))}
      right={!own && <FollowButton following={following} className={ROW_FOLLOW_PILL} onPress={() => (onFollow ? onFollow(following) : void actions.followItem(item.id, !following))} />}
    />
  );
}
