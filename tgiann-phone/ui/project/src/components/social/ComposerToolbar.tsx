import { ChartBar, ImagePlus, Smile } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import IconButton from "@/components/common/IconButton";
import CharCounter from "@/components/social/CharCounter";
import ComposerMediaMenu from "@/components/social/ComposerMediaMenu";
import { cn } from "@/lib/utils";

interface ComposerToolbarProps {
  /** Image chip; hidden in edit mode. Default true. */
  showImage?: boolean;
  canAddImage: boolean;
  /** Pictures still allowed on the draft. */
  mediaRemaining: number;
  mediaMax: number;
  /** Poll button: hidden when undefined (reply mode), disabled while pictures are attached. */
  onPoll?: () => void;
  canAddPoll: boolean;
  pollOn: boolean;
  emojiOpen: boolean;
  onEmoji: () => void;
  count: number;
  limit: number;
  canPost: boolean;
  posting: boolean;
  onPost: () => void;
  postLabel: string;
}

/** Composer bottom row: Image chip, poll and emoji toggles, length meter, Post pill. */
export default function ComposerToolbar({
  showImage = true,
  canAddImage,
  mediaRemaining,
  mediaMax,
  onPoll,
  canAddPoll,
  pollOn,
  emojiOpen,
  onEmoji,
  count,
  limit,
  canPost,
  posting,
  onPost,
  postLabel,
}: ComposerToolbarProps) {
  const t = useSocialTheme();
  const lang = useLang();
  return (
    <div className="flex items-center gap-[calc(var(--u)*8)] pt-[calc(var(--u)*10)]">
      {showImage && (
        <ComposerMediaMenu
          remaining={mediaRemaining}
          mediaMax={mediaMax}
          trigger={
            <button
              type="button"
              disabled={!canAddImage}
              className="flex h-[calc(var(--u)*34)] cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-full pr-[calc(var(--u)*14)] pl-[calc(var(--u)*9)] text-[calc(var(--u)*15)] font-medium transition duration-150 hover:brightness-110 active:scale-96 disabled:cursor-default disabled:opacity-40"
              style={{ background: t.chip, color: t.body }}
            >
              <ImagePlus className="size-[calc(var(--u)*20)]" strokeWidth={2} style={{ color: t.text }} />
              {lang("UI_SOCIAL_COMPOSE_IMAGE")}
            </button>
          }
        />
      )}
      {onPoll && (
        <IconButton
          label={lang("UI_SOCIAL_POLL")}
          size={34}
          onClick={onPoll}
          disabled={!canAddPoll}
          aria-pressed={pollOn}
          style={{ background: pollOn ? t.accent : t.chip, color: pollOn ? "#ffffff" : t.text }}
        >
          <ChartBar className="size-[calc(var(--u)*19)]" strokeWidth={2} />
        </IconButton>
      )}
      <IconButton label={lang("UI_SOCIAL_COMPOSE_EMOJI")} data-emoji-trigger size={34} onClick={onEmoji} style={{ background: emojiOpen ? t.accent : t.chip, color: emojiOpen ? "#ffffff" : t.text }}>
        <Smile className="size-[calc(var(--u)*20)]" strokeWidth={2} />
      </IconButton>
      <span className="flex-1" />
      <CharCounter count={count} limit={limit} />
      <button
        type="button"
        onClick={onPost}
        disabled={!canPost || posting}
        className={cn(
          "h-[calc(var(--u)*36)] cursor-pointer rounded-full px-[calc(var(--u)*20)] text-[calc(var(--u)*15)] font-semibold transition duration-150 hover:brightness-110 active:scale-96 disabled:cursor-default disabled:opacity-50 disabled:hover:brightness-100",
          posting && "opacity-70",
        )}
        style={{ background: t.accent, color: "#ffffff" }}
      >
        {postLabel}
      </button>
    </div>
  );
}
