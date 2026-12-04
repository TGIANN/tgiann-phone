import { Repeat2 } from "lucide-react";
import type { SocialProfileSummary } from "@/types/social";
import { useLang } from "@/hooks/useLang";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";

interface RepostHeaderProps {
  reposter: SocialProfileSummary;
  /** The viewer reposted: "You reposted". */
  mine: boolean;
}

/** "{name} reposted" line above a reposted original; the name opens the reposter. */
export default function RepostHeader({ reposter, mine }: RepostHeaderProps) {
  const { onOpenProfile } = useSocial();
  const t = useSocialTheme();
  const lang = useLang();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenProfile(reposter.id);
      }}
      className="flex w-fit max-w-full cursor-pointer items-center gap-[calc(var(--u)*6)] pl-[calc(var(--u)*24)] text-[calc(var(--u)*13)] leading-none font-semibold hover:underline"
      style={{ color: t.muted }}
    >
      <Repeat2 className="size-[calc(var(--u)*15)] shrink-0" strokeWidth={2.2} />
      <span className="truncate">{lang("UI_SOCIAL_REPOSTED", mine ? lang("UI_SOCIAL_YOU") : reposter.displayName)}</span>
    </button>
  );
}
