/* Big emoji: a message made of only 1 to 3 emoji is drawn large, without a bubble. */

const EMOJI_PARTS = /^[\p{Extended_Pictographic}\p{Emoji_Component}\p{Emoji_Modifier}‍️⃣]+$/u;
const EMOJI_BASE = /[\p{Extended_Pictographic}\p{Regional_Indicator}⃣]/u;
const MAX = 3;

/** Font size in phone units by emoji count (1, 2, 3). */
const SIZES = [52, 44, 36];

let segmenter: Intl.Segmenter | null = null;

/** Emoji count of an emoji only message (1 to 3), else 0. Spaces between the emoji are allowed. */
export function bigEmojiCount(text: string | null | undefined): number {
  if (!text) return 0;
  const body = text.replace(/\s+/g, "");
  if (body === "" || body.length > 64 || !EMOJI_BASE.test(body)) return 0;
  segmenter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
  let count = 0;
  for (const { segment } of segmenter.segment(body)) {
    if (!EMOJI_PARTS.test(segment) || !EMOJI_BASE.test(segment)) return 0;
    count += 1;
    if (count > MAX) return 0;
  }
  return count;
}

/** Font size (phone units) to draw the message at, or 0 when it is a normal text message. */
export function bigEmojiSize(text: string | null | undefined): number {
  const count = bigEmojiCount(text);
  return count > 0 ? SIZES[count - 1] : 0;
}
