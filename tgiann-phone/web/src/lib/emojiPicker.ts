import { useCallback, useEffect, useState } from "react";
import store from "@/app/store";
import { useAppSelector } from "@/app/hooks";
import { setEmojiPicker } from "@/store/phoneSlice";
import type { EmojiTab } from "@/store/phoneTypes";

type PickHandler = (emoji: string) => void;
export type EmojiMediaKind = "gif" | "sticker";
/** A GIF, a sticker or a TGI Avatar face (sticker with a tgiAvatar code) the opener sends as a card. */
type MediaHandler = (kind: EmojiMediaKind, url: string) => void;

export interface EmojiPickerOptions {
  onMedia?: MediaHandler;
  /** Tab shown first. */
  tab?: EmojiTab;
  /** The useEmojiPicker that opened it (it keeps its handlers fresh while it owns the panel). */
  owner?: symbol;
}

/** The one input currently receiving emoji and media (kept out of Redux: a function is not serializable). */
let handler: PickHandler | null = null;
let mediaHandler: MediaHandler | null = null;
let owner: symbol | null = null;

/** Opens the panel; `onPick` null leaves the Emoji tab out (a card is being swapped, there is no text). */
export function openEmojiPicker(onPick: PickHandler | null, options: EmojiPickerOptions = {}) {
  handler = onPick;
  mediaHandler = options.onMedia ?? null;
  owner = options.owner ?? null;
  store.dispatch(setEmojiPicker({ tabs: { emoji: onPick !== null, media: mediaHandler !== null }, tab: options.tab ?? (onPick ? "emoji" : "gif") }));
}

export function closeEmojiPicker() {
  handler = null;
  mediaHandler = null;
  owner = null;
  if (store.getState().phone.emojiPickerOpen) store.dispatch(setEmojiPicker(false));
}

/** Panel → the input that opened it. */
export function pickEmoji(emoji: string) {
  handler?.(emoji);
}

/** Panel → the opener sends the card; the panel closes like an phone sticker send. */
export function pickEmojiMedia(kind: EmojiMediaKind, url: string) {
  mediaHandler?.(kind, url);
  closeEmojiPicker();
}

/** Any text field: `toggle()` on its emoji button, `openAt(tab)` from other buttons (GIF, sticker); the picker
 *  closes with the field. `onMedia` adds the TGI Avatar, GIF and sticker tabs. */
export function useEmojiPicker(onPick: PickHandler, onMedia?: MediaHandler) {
  const open = useAppSelector((s) => s.phone.emojiPickerOpen);
  const [id] = useState(() => Symbol("emojiPicker"));

  const openAt = useCallback((tab: EmojiTab) => openEmojiPicker(onPick, { onMedia, tab, owner: id }), [onPick, onMedia, id]);

  const toggle = useCallback(() => {
    if (store.getState().phone.emojiPickerOpen) closeEmojiPicker();
    else openAt("emoji");
  }, [openAt]);

  // Keep the handlers fresh while open (state captured by onPick changes)
  useEffect(() => {
    if (!open || owner !== id) return;
    handler = onPick;
    mediaHandler = onMedia ?? null;
  }, [open, onPick, onMedia, id]);

  useEffect(
    () => () => {
      if (owner === id) closeEmojiPicker();
    },
    [id],
  );

  return { open, toggle, openAt };
}
