import type { ReactElement } from "react";
import { PenLine, Repeat2 } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import SocialMenu from "@/components/social/SocialMenu";

interface RepostMenuProps {
  trigger: ReactElement;
  reposted: boolean;
  onPick: (kind: "repost" | "quote") => void;
}

/** Repost button menu: repost / undo repost, and quote. */
export default function RepostMenu({ trigger, reposted, onPick }: RepostMenuProps) {
  const lang = useLang();
  return (
    <SocialMenu
      trigger={trigger}
      align="start"
      items={[
        { key: "repost", label: lang(reposted ? "UI_SOCIAL_UNDO_REPOST" : "UI_SOCIAL_ACTION_REPOST"), icon: Repeat2, onSelect: () => onPick("repost") },
        { key: "quote", label: lang("UI_SOCIAL_QUOTE"), icon: PenLine, onSelect: () => onPick("quote") },
      ]}
    />
  );
}
