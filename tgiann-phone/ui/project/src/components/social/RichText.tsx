import { Fragment, type ReactNode } from "react";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";
import { cn } from "@/lib/utils";

const TOKEN = /(@[a-z0-9_]{1,20})|(#[\p{L}\p{N}_]{1,40})|(https?:\/\/[^\s]+)/giu;

interface RichTextProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
}

/** Post/bio text: @mentions, #hashtags and links in the accent; mentions and tags open through the adapter. */
export default function RichText({ text, className, style }: RichTextProps) {
  const { onOpenProfile, onOpenHashtag } = useSocial();
  const t = useSocialTheme();
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    const [token, mention, tag] = match;
    if (mention || tag) {
      const open = () => (mention ? onOpenProfile(mention.slice(1).toLowerCase()) : onOpenHashtag(tag.slice(1).toLowerCase()));
      parts.push(
        <button
          key={index}
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            open();
          }}
          className="cursor-pointer hover:underline"
          style={{ color: t.accent }}
        >
          {token}
        </button>
      );
    } else {
      parts.push(
        <span key={index} className="break-all" style={{ color: t.accent }}>
          {token}
        </span>
      );
    }
    last = index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));

  return (
    <p className={cn("break-words whitespace-pre-wrap", className)} style={style}>
      {parts.map((part, i) => (
        <Fragment key={i}>{part}</Fragment>
      ))}
    </p>
  );
}
