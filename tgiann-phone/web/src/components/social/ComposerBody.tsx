import { useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { clearComposer, setComposer } from "@/store/socialSlice";
import type { SocialCreateInput, SocialLimits, SocialPost } from "@/types/social";
import Avatar from "@/components/Avatar";
import { SHEET_TITLE_H } from "@/components/Sheet";
import { useLang } from "@/hooks/useLang";
import { useSocial, useSocialApp } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";
import { useComposerText } from "@/components/social/useComposerText";
import MentionPopover from "@/components/social/MentionPopover";
import ImageAttachRow from "@/components/social/ImageAttachRow";
import ComposerToolbar from "@/components/social/ComposerToolbar";
import PollBuilder from "@/components/social/PollBuilder";
import { newPollDraft, pollValid } from "@/components/social/pollDraft";
import PostCard from "@/components/social/PostCard";
import QuoteCard from "@/components/social/QuoteCard";
import type { SocialPerks } from "@/components/social/planPerks";

interface ComposerBodyProps {
  onSubmit: (input: SocialCreateInput) => Promise<boolean> | boolean;
  limits: SocialLimits | null;
  perks: SocialPerks;
  /** Reply mode: the parent (shown above with a thread line). */
  replyTo: SocialPost | null;
  /** Quote mode: the quoted post (shown under the text). */
  quote: SocialPost | null;
  /** Edit mode: the own post whose text is being changed (pictures, poll and quote stay as they are). */
  editing?: SocialPost | null;
  onEdit?: (id: number, body: string) => Promise<boolean>;
}

/** Composer content, mounted while the sheet is open: draft text with mentions, pictures or a poll, emoji, Post. */
export default function ComposerBody({ onSubmit, limits, perks, replyTo, quote, editing = null, onEdit }: ComposerBodyProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSocialTheme();
  const { app } = useSocial();
  const { composer, profile } = useSocialApp();
  const { body, media, poll } = composer;
  const text = useComposerText(body);
  const [posting, setPosting] = useState(false);

  const limit = Math.max(limits?.bodyMax ?? 280, perks.bodyMax ?? 0);
  const mediaMax = Math.max(limits?.mediaMax ?? 1, perks.mediaMax ?? 0);
  const pollMax = limits?.pollMaxOptions ?? 4;
  const length = body.trim().length;
  const canPost = editing
    ? onEdit !== undefined && body.length <= limit && (length > 0 || editing.media.length > 0) && body.trim() !== (editing.body ?? "")
    : body.length <= limit && (poll ? length > 0 && pollValid(poll, pollMax) : length > 0 || media.length > 0);

  const submit = async () => {
    if (!canPost || posting) return;
    setPosting(true);
    if (editing && onEdit) {
      const saved = await onEdit(editing.id, body.trim()).catch(() => false);
      setPosting(false);
      if (saved) dispatch(clearComposer(app));
      return;
    }
    const input: SocialCreateInput = { body: body.trim() || undefined, media: media.length > 0 ? media : undefined, kind: replyTo ? "reply" : quote ? "quote" : "post" };
    if (replyTo) input.parentId = replyTo.id;
    if (quote) input.quoteId = quote.id;
    if (poll && !replyTo) input.poll = { options: poll.options.map((o) => o.trim()).filter(Boolean), durationMinutes: poll.durationMinutes };
    const ok = await Promise.resolve(onSubmit(input)).catch(() => false);
    setPosting(false);
    if (ok) dispatch(clearComposer(app));
  };

  return (
    <div className="relative flex flex-col gap-[calc(var(--u)*12)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*34)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H})` }}>
      {replyTo && (
        <div className="relative px-[calc(var(--u)*14)] opacity-80">
          <PostCard post={replyTo} compact />
          <span className="absolute top-[calc(var(--u)*46)] -bottom-[calc(var(--u)*12)] left-[calc(var(--u)*33)] w-[calc(var(--u)*2)] rounded-full" style={{ background: t.divider }} />
        </div>
      )}
      <div className="rounded-[calc(var(--u)*25)] p-[calc(var(--u)*10)]" style={{ background: t.card }}>
        <div data-emoji-keep className="relative flex min-h-[calc(var(--u)*160)] items-start gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*18)] p-[calc(var(--u)*12)]" style={{ border: `1px solid ${t.divider}` }}>
          <Avatar src={profile?.avatarUrl} name={profile?.displayName} initialSize={12} className="size-[calc(var(--u)*30)] shrink-0" />
          <textarea
            {...text.textareaProps}
            onFocus={editing ? (e) => e.currentTarget.setSelectionRange(e.currentTarget.value.length, e.currentTarget.value.length) : undefined}
            placeholder={lang(replyTo ? "UI_SOCIAL_POST_REPLY_PLACEHOLDER" : "UI_SOCIAL_COMPOSE_PLACEHOLDER")}
            className="max-h-[calc(var(--u)*240)] min-w-0 flex-1 resize-none bg-transparent pt-[calc(var(--u)*4)] text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] outline-none [&::-webkit-scrollbar]:hidden"
            style={{ color: t.text }}
          />
          <MentionPopover items={text.mentions} active={text.activeMention} onPick={text.pickMention} onHover={text.setActiveMention} />
        </div>
        <ImageAttachRow urls={media} onRemove={(i) => dispatch(setComposer({ app, media: media.filter((_, j) => j !== i) }))} />
        {poll && !replyTo && (
          <div className="pt-[calc(var(--u)*10)]">
            <PollBuilder poll={poll} maxOptions={pollMax} maxDays={limits?.pollMaxDays ?? 7} onChange={(next) => dispatch(setComposer({ app, poll: next }))} onRemove={() => dispatch(setComposer({ app, poll: null }))} />
          </div>
        )}
        {quote && (
          <div className="pt-[calc(var(--u)*10)]">
            <QuoteCard post={quote} />
          </div>
        )}
        <ComposerToolbar
          showImage={!editing}
          canAddImage={!poll && media.length < mediaMax}
          mediaRemaining={mediaMax - media.length}
          mediaMax={mediaMax}
          onPoll={replyTo || editing ? undefined : () => dispatch(setComposer({ app, poll: poll ? null : newPollDraft() }))}
          canAddPoll={media.length === 0}
          pollOn={poll !== null}
          emojiOpen={text.emoji.open}
          onEmoji={text.emoji.toggle}
          count={body.length}
          limit={limit}
          canPost={canPost}
          posting={posting}
          onPost={() => void submit()}
          postLabel={lang(editing ? "UI_SOCIAL_SAVE_EDIT" : replyTo ? "UI_SOCIAL_REPLY" : "UI_SOCIAL_POST")}
        />
      </div>
    </div>
  );
}
