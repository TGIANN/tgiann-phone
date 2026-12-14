import { useEffect, useState } from "react";
import {
  $createParagraphNode,
  $getSelection,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  type LexicalEditor,
  type TextFormatType,
} from "lexical";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  $isQuoteNode,
} from "@lexical/rich-text";
import {
  $isListNode,
  INSERT_CHECK_LIST_COMMAND,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  ListNode,
  REMOVE_LIST_COMMAND,
} from "@lexical/list";
import { $setBlocksType } from "@lexical/selection";
import { $getNearestNodeOfType } from "@lexical/utils";

export type NoteBlock =
  "h1" | "h2" | "h3" | "paragraph" | "quote" | "bullet" | "number" | "check";
export type NoteMark = "bold" | "italic" | "strikethrough";

export interface NoteFormat {
  block: NoteBlock;
  marks: Record<NoteMark, boolean>;
}

const EMPTY: NoteFormat = {
  block: "paragraph",
  marks: { bold: false, italic: false, strikethrough: false },
};

function readFormat(): NoteFormat {
  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return EMPTY;
  const anchor = selection.anchor.getNode();
  const top = anchor.getKey() === "root" ? null : anchor.getTopLevelElement();
  const list = $getNearestNodeOfType(anchor, ListNode);
  let block: NoteBlock = "paragraph";
  if (list && $isListNode(list)) block = list.getListType();
  else if ($isHeadingNode(top)) block = top.getTag() as NoteBlock;
  else if ($isQuoteNode(top)) block = "quote";
  return {
    block,
    marks: {
      bold: selection.hasFormat("bold"),
      italic: selection.hasFormat("italic"),
      strikethrough: selection.hasFormat("strikethrough"),
    },
  };
}

/** Turns the blocks under the caret into `block`; the list the caret already sits in turns back into text. */
export function applyBlock(
  editor: LexicalEditor,
  current: NoteBlock,
  block: NoteBlock,
) {
  const inList =
    current === "bullet" || current === "number" || current === "check";
  if (block === "bullet" || block === "number" || block === "check") {
    if (current === block)
      editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
    else
      editor.dispatchCommand(
        block === "bullet"
          ? INSERT_UNORDERED_LIST_COMMAND
          : block === "number"
            ? INSERT_ORDERED_LIST_COMMAND
            : INSERT_CHECK_LIST_COMMAND,
        undefined,
      );
    return;
  }
  if (inList) editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
  editor.update(() => {
    const selection = $getSelection();
    if (!$isRangeSelection(selection)) return;
    const target =
      current === block && block !== "paragraph" ? "paragraph" : block;
    $setBlocksType(selection, () =>
      target === "paragraph"
        ? $createParagraphNode()
        : target === "quote"
          ? $createQuoteNode()
          : $createHeadingNode(target as "h1" | "h2" | "h3"),
    );
  });
}

export const toggleMark = (editor: LexicalEditor, mark: NoteMark) =>
  editor.dispatchCommand(FORMAT_TEXT_COMMAND, mark as TextFormatType);

/** Block and marks at the caret, kept current while the editor changes. */
export function useNoteFormat() {
  const [editor] = useLexicalComposerContext();
  const [format, setFormat] = useState<NoteFormat>(EMPTY);
  useEffect(
    () =>
      editor.registerUpdateListener(({ editorState }) =>
        editorState.read(() => setFormat(readFormat())),
      ),
    [editor],
  );
  return { editor, format };
}
