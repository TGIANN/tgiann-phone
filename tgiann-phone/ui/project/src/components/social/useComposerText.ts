import { useCallback, useLayoutEffect, useState, type KeyboardEvent } from "react";
import { useAppDispatch } from "@/app/hooks";
import { setComposer } from "@/store/socialSlice";
import type { SocialProfileSummary } from "@/types/social";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import { useEmojiPicker } from "@/lib/emojiPicker";
import { useSocial } from "@/components/social/SocialContext";
import { useMentionSearch } from "@/components/social/useMentionSearch";

const MENTION = /(^|\s)@([a-z0-9_]{1,20})$/i;

/** Draft textarea of the composer: store-backed body, caret, @mention autocomplete (arrows / Enter / Tab), emoji insert, auto height. */
export function useComposerText(body: string) {
  const dispatch = useAppDispatch();
  const { app } = useSocial();
  const textRef = useSheetFocus<HTMLTextAreaElement>(true);
  const [caret, setCaret] = useState(body.length);
  const [activeMention, setActiveMention] = useState(0);

  const mentionMatch = MENTION.exec(body.slice(0, caret));
  const mentions = useMentionSearch(mentionMatch ? mentionMatch[2].toLowerCase() : null);

  const setBody = useCallback(
    (next: string, nextCaret: number) => {
      dispatch(setComposer({ app, body: next }));
      setCaret(nextCaret);
      setActiveMention(0);
      requestAnimationFrame(() => textRef.current?.setSelectionRange(nextCaret, nextCaret));
    },
    [app, dispatch, textRef]
  );

  const insert = useCallback(
    (text: string) => {
      const at = Math.min(caret, body.length);
      setBody(body.slice(0, at) + text + body.slice(at), at + text.length);
    },
    [body, caret, setBody]
  );

  const emoji = useEmojiPicker(insert);

  const pickMention = (target: SocialProfileSummary) => {
    if (!mentionMatch) return;
    const start = caret - mentionMatch[2].length - 1;
    const text = `@${target.handle} `;
    setBody(body.slice(0, start) + text + body.slice(caret), start + text.length);
    textRef.current?.focus();
  };

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [body, textRef]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    e.stopPropagation();
    if (mentions.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActiveMention((i) => (i + (e.key === "ArrowDown" ? 1 : mentions.length - 1)) % mentions.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      pickMention(mentions[Math.min(activeMention, mentions.length - 1)]);
    }
  };

  const textareaProps = {
    ref: textRef,
    value: body,
    rows: 1,
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      dispatch(setComposer({ app, body: e.target.value }));
      setCaret(e.target.selectionStart);
      setActiveMention(0);
    },
    onSelect: (e: React.SyntheticEvent<HTMLTextAreaElement>) => setCaret(e.currentTarget.selectionStart),
    onKeyDown,
  };

  return { textareaProps, mentions, activeMention, setActiveMention, pickMention, emoji };
}
