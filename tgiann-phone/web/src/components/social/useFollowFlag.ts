import { useAppSelector } from "@/app/hooks";
import { isFollowing } from "@/store/socialSlice";
import { useSocial } from "@/components/social/SocialContext";

/** Live "viewer follows id" for rows that only carry a summary; `fallback` = the row's own value. */
export function useFollowFlag(id: number, fallback = false): boolean {
  const { app } = useSocial();
  return useAppSelector((s) => {
    const a = s.social.apps[app];
    return a ? isFollowing(a, id, fallback) : fallback;
  });
}

/** Viewer's own profile id (rows hide their follow pill for it). */
export function useOwnProfileId(): number | undefined {
  const { app } = useSocial();
  return useAppSelector((s) => s.social.apps[app]?.profile?.id);
}
