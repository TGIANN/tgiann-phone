import { useRef, type RefObject } from "react";
import type { LexicalEditor } from "lexical";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { CheckListPlugin } from "@lexical/react/LexicalCheckListPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { EditorRefPlugin } from "@lexical/react/LexicalEditorRefPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { ListItemNode, ListNode } from "@lexical/list";
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
} from "@lexical/markdown";
import { NOTE_THEME } from "@/components/apps/notes/rich/noteTheme";
import { NOTE_TRANSFORMERS } from "@/components/apps/notes/rich/noteMarkdown";
import NoteSelectionBar from "@/components/apps/notes/rich/NoteSelectionBar";

interface NoteRichEditorProps {
  /** Markdown the note starts with. */
  initial: string;
  onChange: (markdown: string) => void;
  placeholder: string;
  color: string;
  muted: string;
  editorRef: RefObject<LexicalEditor | null>;
}

/** Note body: Lexical rich text kept as Markdown, Markdown shortcuts while typing, a small format box over selected text for the rest. */
export default function NoteRichEditor({
  initial,
  onChange,
  placeholder,
  color,
  muted,
  editorRef,
}: NoteRichEditorProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const config = {
    namespace: "note",
    theme: NOTE_THEME,
    nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode],
    editorState: () =>
      $convertFromMarkdownString(initial, NOTE_TRANSFORMERS, undefined, true),
    onError: (error: Error) => console.error(error),
  };

  return (
    <LexicalComposer initialConfig={config}>
      <div
        className="ph-scroll relative mt-[calc(var(--u)*8)] min-h-0 flex-1 overflow-y-auto"
        style={{ color }}
      >
        <div ref={anchorRef} className="relative min-h-full">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                className="min-h-full pb-[calc(var(--u)*40)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*21)] outline-none"
                aria-placeholder={placeholder}
                placeholder={
                  <div
                    className="pointer-events-none absolute top-0 left-0 text-[calc(var(--u)*14)] leading-[calc(var(--u)*21)]"
                    style={{ color: muted }}
                  >
                    {placeholder}
                  </div>
                }
              />
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
          <NoteSelectionBar anchorRef={anchorRef} />
        </div>
      </div>
      <HistoryPlugin />
      <ListPlugin />
      <CheckListPlugin />
      <MarkdownShortcutPlugin transformers={NOTE_TRANSFORMERS} />
      <OnChangePlugin
        ignoreSelectionChange
        onChange={(state) =>
          state.read(() =>
            onChange(
              $convertToMarkdownString(NOTE_TRANSFORMERS, undefined, true),
            ),
          )
        }
      />
      <EditorRefPlugin editorRef={editorRef} />
    </LexicalComposer>
  );
}
