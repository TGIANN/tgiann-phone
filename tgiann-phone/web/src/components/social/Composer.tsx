import { useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { clearComposer, setComposer } from "@/store/socialSlice";
import { findPost } from "@/store/socialMerge";
import type { SocialCreateInput, SocialLimits } from "@/types/social";
import Sheet from "@/components/Sheet";
import { useLang } from "@/hooks/useLang";
import { useSocial, useSocialApp } from "@/components/social/SocialContext";
import { useSocialActions } from "@/components/social/useSocialActions";
import ComposerBody from "@/components/social/ComposerBody";
import { perksOf, type SocialPerks } from "@/components/social/planPerks";

export interface ComposerProps {
  /** Defaults to the store's `composer.open`. */
  open?: boolean;
  /** Defaults to closing through the store (reply/quote target dropped, text kept). */
  onClose?: () => void;
  /** Resolves true when the post went out; the draft is cleared then. Defaults to `useSocialActions().createPost`. */
  onSubmit?: (input: SocialCreateInput) => Promise<boolean> | boolean;
  /** Default: the store's limits. */
  limits?: SocialLimits | null;
  /** Default: what the viewer's own plans unlock. */
  perks?: SocialPerks;
  /** Edit mode save (`composer.editId`); resolves true when the post was updated. Without it edit mode cannot save. */
  onEdit?: (id: number, body: string) => Promise<boolean>;
}

/** Post / Reply / Quote / Edit sheet. The draft (text, pictures, poll, reply/quote target) lives in the social slice (`composer`),
 *  so the camera round trip keeps it. The mode stays frozen while the sheet slides out. Open it with `setComposer({ open: true })` or the `reply` / `quote` actions. */
export default function Composer({ open, onClose, onSubmit, limits, perks, onEdit }: ComposerProps) {
  const dispatch = useAppDispatch();
  const { app } = useSocial();
  const lang = useLang();
  const state = useSocialApp();
  const actions = useSocialActions();
  const { composer } = state;
  const isOpen = open ?? composer.open;
  const [target, setTarget] = useState({ replyTo: composer.replyTo, quoteId: composer.quoteId, editId: composer.editId });
  if (isOpen && (target.replyTo !== composer.replyTo || target.quoteId !== composer.quoteId || target.editId !== composer.editId)) setTarget({ replyTo: composer.replyTo, quoteId: composer.quoteId, editId: composer.editId });
  const replyTo = target.replyTo !== null ? (findPost(state, target.replyTo) ?? null) : null;
  const quote = target.quoteId !== null ? (findPost(state, target.quoteId) ?? null) : null;
  const editing = target.editId !== null ? (findPost(state, target.editId) ?? null) : null;
  const title = lang(editing ? "UI_SOCIAL_EDIT_POST" : replyTo ? "UI_SOCIAL_REPLY" : quote ? "UI_SOCIAL_QUOTE" : "UI_SOCIAL_COMPOSE");
  const closeDraft = onClose ?? (() => dispatch(setComposer({ app, open: false, replyTo: null, quoteId: null })));
  // An edit is not a draft: leaving drops it so the next new post starts empty
  const close = composer.editId !== null ? () => dispatch(clearComposer(app)) : closeDraft;

  return (
    <Sheet open={isOpen} onClose={close} theme={app} draggable={false} title={title}>
      <ComposerBody
        onSubmit={onSubmit ?? actions.createPost}
        limits={limits !== undefined ? limits : state.limits}
        perks={perks ?? perksOf(state.profile, state.features)}
        replyTo={editing ? null : replyTo}
        quote={editing ? null : quote}
        editing={editing}
        onEdit={onEdit}
      />
    </Sheet>
  );
}
