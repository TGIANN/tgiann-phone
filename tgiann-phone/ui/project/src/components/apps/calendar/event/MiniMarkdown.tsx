import type { ReactNode } from "react";

type Block = { kind: "p"; lines: string[] } | { kind: "ul" | "ol"; items: string[] } | { kind: "h"; text: string };

const INLINE = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|_[^_\s][^_]*_|`[^`]+`|!?\[[^\]]*\]\([^)]*\))/g;

/** Bold, italic, code and links (link text only) as React nodes; never HTML. */
function inline(text: string, key: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const k = `${key}-${i}`;
    if (/^(\*\*|__).+(\*\*|__)$/.test(part)) return <strong key={k} className="font-semibold">{part.slice(2, -2)}</strong>;
    if (/^[*_].+[*_]$/.test(part) && part.length > 2) return <em key={k}>{part.slice(1, -1)}</em>;
    if (/^`.+`$/.test(part)) return <span key={k} className="font-mono">{part.slice(1, -1)}</span>;
    const link = /^!?\[([^\]]*)\]\([^)]*\)$/.exec(part);
    if (link) return <span key={k} className="underline">{link[1]}</span>;
    return part;
  });
}

function parse(src: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of src.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    const last = blocks[blocks.length - 1];
    const ul = /^\s*[-*+]\s+(.*)$/.exec(line);
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const h = /^\s*#{1,6}\s+(.*)$/.exec(line);
    if (!line.trim()) blocks.push({ kind: "p", lines: [] });
    else if (h) blocks.push({ kind: "h", text: h[1] });
    else if (ul) {
      if (last?.kind === "ul") last.items.push(ul[1]);
      else blocks.push({ kind: "ul", items: [ul[1]] });
    } else if (ol) {
      if (last?.kind === "ol") last.items.push(ol[1]);
      else blocks.push({ kind: "ol", items: [ol[1]] });
    }
    else if (last?.kind === "p") last.lines.push(line.replace(/^>\s?/, ""));
    else blocks.push({ kind: "p", lines: [line.replace(/^>\s?/, "")] });
  }
  return blocks.filter((b) => b.kind !== "p" || b.lines.length > 0);
}

interface MiniMarkdownProps {
  text: string;
  className?: string;
  color?: string;
  strong?: string;
}

/** Tiny Markdown subset for public event descriptions: paragraphs, line breaks, lists, headings, bold / italic, links as text. */
export default function MiniMarkdown({ text, className, color, strong }: MiniMarkdownProps) {
  return (
    <div className={className} style={{ color }}>
      {parse(text).map((b, i) => {
        const k = `b${i}`;
        if (b.kind === "h") return <p key={k} className="mb-[calc(var(--u)*6)] font-semibold" style={{ color: strong }}>{inline(b.text, k)}</p>;
        if (b.kind !== "p") {
          return (
            <div key={k} className="mb-[calc(var(--u)*10)] flex flex-col gap-[calc(var(--u)*3)]">
              {b.items.map((item, j) => (
                <div key={`${k}-${j}`} className="flex gap-[calc(var(--u)*8)]">
                  <span className="shrink-0 tabular-nums">{b.kind === "ol" ? `${j + 1}.` : "•"}</span>
                  <span className="min-w-0 break-words">{inline(item, `${k}-${j}`)}</span>
                </div>
              ))}
            </div>
          );
        }
        return (
          <p key={k} className="mb-[calc(var(--u)*10)] break-words">
            {b.lines.map((line, j) => (
              <span key={`${k}-${j}`}>
                {j > 0 && <br />}
                {inline(line, `${k}-${j}`)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
