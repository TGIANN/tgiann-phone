import type { ReactNode } from "react";
import type { SocialProfile } from "@/types/social";
import Avatar from "@/components/Avatar";
import RemoteImage from "@/components/RemoteImage";
import { useAppDispatch } from "@/app/hooks";
import { setFullscreenItems, type GalleryItem } from "@/store/gallerySlice";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";

export const PROFILE_BANNER_H = 160;

/** Banner and overlapping avatar; each opens full size when it has a picture. `actions` sits to the right of the avatar. */
export default function ProfileImages({
  profile,
  actions,
}: {
  profile: Pick<SocialProfile, "bannerUrl" | "avatarUrl" | "displayName">;
  actions?: ReactNode;
}) {
  const t = useSocialTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const open = (url: string, orientation: GalleryItem["orientation"]) =>
    dispatch(
      setFullscreenItems({
        items: [{ id: -1, url, type: "image", createdAt: 0, orientation }],
        index: 0,
      }),
    );
  const avatar = (
    <Avatar
      src={profile.avatarUrl}
      name={profile.displayName}
      initialSize={30}
      className="size-[calc(var(--u)*80)]"
    />
  );
  const pressable =
    "cursor-pointer transition-opacity duration-150 hover:opacity-90 active:opacity-75";

  return (
    <>
      <div
        className="relative w-full overflow-hidden"
        style={{
          height: `calc(var(--u) * ${PROFILE_BANNER_H})`,
          background: `linear-gradient(135deg, ${t.accent} 0%, ${t.accent}55 100%)`,
        }}
      >
        {profile.bannerUrl && (
          <button
            type="button"
            aria-label={lang("UI_SOCIAL_BANNER")}
            onClick={() => open(profile.bannerUrl!, "landscape")}
            className={`absolute inset-0 ${pressable}`}
          >
            <RemoteImage
              src={profile.bannerUrl}
              fallback={null}
              className="size-full object-cover"
            />
          </button>
        )}
      </div>
      <div className="flex items-start justify-between px-[calc(var(--u)*20)]">
        <span
          className="relative z-10 -mt-[calc(var(--u)*43)] rounded-full p-[calc(var(--u)*4)]"
          style={{ background: t.bg }}
        >
          {profile.avatarUrl ? (
            <button
              type="button"
              aria-label={lang("UI_SOCIAL_AVATAR")}
              onClick={() => open(profile.avatarUrl!, "square")}
              className={`block rounded-full ${pressable}`}
            >
              {avatar}
            </button>
          ) : (
            avatar
          )}
        </span>
        {actions}
      </div>
    </>
  );
}
