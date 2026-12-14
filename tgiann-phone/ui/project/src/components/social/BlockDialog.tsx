import { useState } from "react";
import type { SocialProfileSummary } from "@/types/social";
import Dialog from "@/components/Dialog";
import { useLang } from "@/hooks/useLang";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialActions } from "@/components/social/useSocialActions";

interface BlockDialogProps {
  open: boolean;
  /** Kept on screen while the dialog fades out after `profile` goes null. */
  profile: SocialProfileSummary | null;
  /** true = block, false = unblock. */
  on: boolean;
  onClose: () => void;
  /** Default: optimistic `useSocialActions().block` (toasts). The dialog closes right away. */
  onConfirm?: (profile: SocialProfileSummary, on: boolean) => void;
}

/** "Block @handle?" / "Unblock @handle?" confirm. */
export default function BlockDialog({ open, profile, on, onClose, onConfirm }: BlockDialogProps) {
  const { app } = useSocial();
  const lang = useLang();
  const actions = useSocialActions();
  const [shown, setShown] = useState({ profile, on });
  if (open && profile && (shown.profile !== profile || shown.on !== on)) setShown({ profile, on });
  const target = shown.profile;
  const handle = target ? `@${target.handle}` : "";

  const confirm = () => {
    onClose();
    if (!target) return;
    if (onConfirm) onConfirm(target, shown.on);
    else void actions.block(target, shown.on);
  };

  return (
    <Dialog
      open={open && target !== null}
      theme={app}
      title={lang(shown.on ? "UI_SOCIAL_BLOCK_TITLE" : "UI_SOCIAL_UNBLOCK_TITLE", handle)}
      message={lang(shown.on ? "UI_SOCIAL_BLOCK_DESC" : "UI_SOCIAL_UNBLOCK_DESC")}
      onClose={onClose}
      actions={[
        { label: lang("UI_CANCEL"), onPress: onClose },
        { label: lang(shown.on ? "UI_SOCIAL_BLOCK" : "UI_SOCIAL_UNBLOCK"), onPress: confirm, bold: true, danger: shown.on },
      ]}
    />
  );
}
