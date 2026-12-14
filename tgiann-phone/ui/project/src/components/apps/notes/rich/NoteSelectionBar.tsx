import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { $getSelection, $isRangeSelection } from "lexical";
import {
  faBold,
  faItalic,
  faListCheck,
  faListOl,
  faListUl,
  faQuoteLeft,
  faStrikethrough,
  type IconDefinition,
} from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import Tooltip from "@/components/Tooltip";
import {
  applyBlock,
  toggleMark,
  useNoteFormat,
  type NoteBlock,
  type NoteMark,
} from "@/components/apps/notes/rich/useNoteFormat";

const ACCENT = "#0089ff";
const GAP_PX = 8;

type Tool =
  | {
      kind: "block";
      block: NoteBlock;
      text?: string;
      icon?: IconDefinition;
      label: string;
    }
  | { kind: "mark"; mark: NoteMark; icon: IconDefinition; label: string };

const TOOLS: (Tool | "sep")[] = [
  { kind: "block", block: "h1", text: "H1", label: "UI_NOTE_FMT_TITLE" },
  { kind: "block", block: "h2", text: "H2", label: "UI_NOTE_FMT_HEADING" },
  { kind: "block", block: "h3", text: "H3", label: "UI_NOTE_FMT_SUBHEADING" },
  "sep",
  { kind: "mark", mark: "bold", icon: faBold, label: "UI_NOTE_FMT_BOLD" },
  { kind: "mark", mark: "italic", icon: faItalic, label: "UI_NOTE_FMT_ITALIC" },
  {
    kind: "mark",
    mark: "strikethrough",
    icon: faStrikethrough,
    label: "UI_NOTE_FMT_STRIKE",
  },
  "sep",
  {
    kind: "block",
    block: "bullet",
    icon: faListUl,
    label: "UI_NOTE_FMT_BULLETS",
  },
  {
    kind: "block",
    block: "number",
    icon: faListOl,
    label: "UI_NOTE_FMT_NUMBERS",
  },
  {
    kind: "block",
    block: "check",
    icon: faListCheck,
    label: "UI_NOTE_FMT_CHECKLIST",
  },
  {
    kind: "block",
    block: "quote",
    icon: faQuoteLeft,
    label: "UI_NOTE_FMT_QUOTE",
  },
];

interface Place {
  /** Selection box in the anchor's own (unscaled) pixels. */
  top: number;
  bottom: number;
  center: number;
}

/** Small format box that pops up over (or under) selected text. Pressing a button keeps the selection. */
export default function NoteSelectionBar({
  anchorRef,
}: {
  anchorRef: RefObject<HTMLDivElement | null>;
}) {
  const lang = useLang();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const { editor, format } = useNoteFormat();
  const [place, setPlace] = useState<Place | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<{ top: number; left: number } | null>(
    null,
  );

  useEffect(
    () =>
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          const selection = $getSelection();
          const dom = window.getSelection();
          const anchor = anchorRef.current;
          if (
            !$isRangeSelection(selection) ||
            selection.isCollapsed() ||
            !dom ||
            dom.rangeCount === 0 ||
            !anchor
          )
            return setPlace(null);
          const rect = dom.getRangeAt(0).getBoundingClientRect();
          const box = anchor.getBoundingClientRect();
          // The phone is scaled: client pixels back to the anchor's own pixels
          const scale = box.width / (anchor.offsetWidth || box.width) || 1;
          setPlace({
            top: (rect.top - box.top) / scale,
            bottom: (rect.bottom - box.top) / scale,
            center: (rect.left + rect.width / 2 - box.left) / scale,
          });
        });
      }),
    [editor, anchorRef],
  );

  // Above the selection when it fits, else under it; kept inside the editor's width
  useLayoutEffect(() => {
    const bar = barRef.current;
    const anchor = anchorRef.current;
    if (!place || !bar || !anchor) return setStyle(null);
    const w = bar.offsetWidth;
    const h = bar.offsetHeight;
    const left = Math.min(
      Math.max(place.center - w / 2, 0),
      Math.max(0, anchor.offsetWidth - w),
    );
    const above = place.top - h - GAP_PX;
    setStyle({ top: above >= 0 ? above : place.bottom + GAP_PX, left });
  }, [place, anchorRef]);

  if (!place) return null;
  return (
    <div
      ref={barRef}
      className="absolute z-30 flex items-center gap-[calc(var(--u)*2)] rounded-[calc(var(--u)*12)] p-[calc(var(--u)*4)] [box-shadow:0_calc(var(--u)*6)_calc(var(--u)*20)_rgba(0,0,0,0.3)]"
      style={{
        top: style?.top ?? 0,
        left: style?.left ?? 0,
        visibility: style ? "visible" : "hidden",
        background: dark ? "#2c2f36" : "#ffffff",
        color: dark ? "#ffffff" : "#1a1a1a",
      }}
      onMouseDown={(e) => e.preventDefault()}
    >
      {TOOLS.map((tool, i) =>
        tool === "sep" ? (
          <span
            key={`sep${i}`}
            className="mx-[calc(var(--u)*2)] h-[calc(var(--u)*16)] w-px"
            style={{
              background: dark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.12)",
            }}
          />
        ) : (
          <ToolButton
            key={tool.kind === "mark" ? tool.mark : tool.block}
            label={lang(tool.label)}
            icon={tool.icon}
            text={tool.kind === "block" ? tool.text : undefined}
            active={
              tool.kind === "mark"
                ? format.marks[tool.mark]
                : format.block === tool.block
            }
            onPress={() =>
              tool.kind === "mark"
                ? toggleMark(editor, tool.mark)
                : applyBlock(editor, format.block, tool.block)
            }
          />
        ),
      )}
    </div>
  );
}

function ToolButton({
  label,
  icon,
  text,
  active,
  onPress,
}: {
  label: string;
  icon?: IconDefinition;
  text?: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Tooltip label={label} asChild>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        onClick={onPress}
        className="flex size-[calc(var(--u)*26)] cursor-pointer items-center justify-center rounded-[calc(var(--u)*8)] text-[calc(var(--u)*11)] font-bold transition-colors duration-150 hover:bg-[rgba(127,127,127,0.2)]"
        style={{
          background: active ? ACCENT : undefined,
          color: active ? "#ffffff" : undefined,
        }}
      >
        {icon ? (
          <FaIcon icon={icon} className="size-[calc(var(--u)*12)]" />
        ) : (
          text
        )}
      </button>
    </Tooltip>
  );
}
