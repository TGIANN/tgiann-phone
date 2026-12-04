import type { ReactNode, UIEvent } from "react";
import { ChevronLeft } from "lucide-react";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { RoundButton } from "@/components/apps/mail/parts";
import { useMailTheme } from "@/components/apps/mail/mailTheme";

/** Top of the scrolling content: the header row (58-102) plus a 16u gap, in u. */
export const MAIL_TOP = 118;
const EDGE_H = 150;

interface MailScreenProps {
  /** Inline title that fades in once the content scrolls under the header. */
  title: string;
  /** Hex page color (the edge fade tints to it). */
  bg: string;
  onBack?: () => void;
  backLabel?: string;
  right?: ReactNode;
  resetKey?: unknown;
  /** Scrolling body; wire the handler to its scroll container. */
  children: (onScroll: (e: UIEvent<HTMLElement>) => void) => ReactNode;
  /** Floating layer over the body (toolbars, compose button). */
  overlay?: ReactNode;
  /** The title sits in the header row beside the back button instead of scrolling in. */
  inlineTitle?: boolean;
}

/** Mail screen shell: round back button and trailing controls over a full-height body that scrolls under them through the scroll edge fade. */
export default function MailScreen({ title, bg, onBack, backLabel, right, resetKey, children, overlay, inlineTitle = false }: MailScreenProps) {
  const t = useMailTheme();
  const edge = useScrollEdge(resetKey);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: bg }}>
      {children(edge.onScroll)}
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={bg} color={t.text} title={inlineTitle ? undefined : title} titleTop={71} height={EDGE_H} />
      <div className="pointer-events-none absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*58)] z-20 flex h-[calc(var(--u)*44)] items-center gap-[calc(var(--u)*8)]">
        {onBack && backLabel && (
          <span className="pointer-events-auto">
            <RoundButton icon={ChevronLeft} label={backLabel} onPress={onBack} />
          </span>
        )}
        {inlineTitle && (
          <h1 className="min-w-0 shrink truncate text-[calc(var(--u)*22)] leading-[calc(var(--u)*28)] font-bold tracking-[-0.01em]" style={{ color: t.text }}>
            {title}
          </h1>
        )}
        {right && <div className="pointer-events-auto ml-auto flex min-w-0 items-center gap-[calc(var(--u)*8)]">{right}</div>}
      </div>
      {overlay}
    </div>
  );
}
