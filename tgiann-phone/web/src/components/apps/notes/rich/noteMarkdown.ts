import {
  BOLD_ITALIC_STAR,
  BOLD_STAR,
  CHECK_LIST,
  HEADING,
  ITALIC_STAR,
  ORDERED_LIST,
  QUOTE,
  STRIKETHROUGH,
  UNORDERED_LIST,
  type Transformer,
} from "@lexical/markdown";

/** What a note body keeps as Markdown: headings, quote, lists (check list before the bullet one), bold, italic, strike. */
export const NOTE_TRANSFORMERS: Transformer[] = [
  HEADING,
  QUOTE,
  CHECK_LIST,
  UNORDERED_LIST,
  ORDERED_LIST,
  BOLD_ITALIC_STAR,
  BOLD_STAR,
  ITALIC_STAR,
  STRIKETHROUGH,
];

/** Note body without its Markdown marks, for list previews, search and the character count. */
export function plainNote(markdown: string): string {
  return markdown
    .split("\n")
    .map((line) =>
      line
        .replace(
          /^\s*(#{1,6}\s+|>\s?|[-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+\.\s+)/,
          "",
        )
        .replace(/(\*\*\*|\*\*|\*|~~)(.+?)\1/g, "$2"),
    )
    .join("\n")
    .trim();
}
