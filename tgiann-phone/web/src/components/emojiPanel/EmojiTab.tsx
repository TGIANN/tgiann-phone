import { useState } from "react";
import { EmojiPicker } from "frimousse";
import useLocalStorageState from "use-local-storage-state";
import { useLang } from "@/hooks/useLang";
import { pickEmoji } from "@/lib/emojiPicker";
import { cn } from "@/lib/utils";
import { resourceFile } from "@/lib/resourceFile";
import { EMOJI_FONT, type PanelColors } from "@/components/emojiPanel/panelColors";
import { PANEL_SEARCH_INPUT, PanelSearch } from "@/components/emojiPanel/PanelSearch";

const COLUMNS = 8;
const RECENT_MAX = 16;
/** Emoji data lives in the resource (emoji/en/*.json); the dev server takes the CDN. */
const EMOJI_DATA_URL = import.meta.env.DEV ? undefined : resourceFile("emoji");

/** Emoji tab: search, skin tone, recents and the full list; a pick goes into the field that opened the panel. */
export default function EmojiTab({ colors }: { colors: PanelColors }) {
  const lang = useLang();
  const [search, setSearch] = useState("");
  const [recent, setRecent] = useLocalStorageState<string[]>("tgiann-phone.recentEmoji", { defaultValue: [] });
  const { bg, text, muted, field, hover } = colors;

  const select = (emoji: string) => {
    pickEmoji(emoji);
    setRecent((prev) => [emoji, ...prev.filter((e) => e !== emoji)].slice(0, RECENT_MAX));
  };

  return (
    <EmojiPicker.Root
      locale="en"
      columns={COLUMNS}
      emojibaseUrl={EMOJI_DATA_URL}
      onEmojiSelect={({ emoji }) => select(emoji)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex items-center gap-[1vh] px-[1.4vh] pt-[1.4vh] pb-[1vh]">
        <PanelSearch colors={colors}>
          <EmojiPicker.Search
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder={lang("UI_EMOJI_SEARCH")}
            className={PANEL_SEARCH_INPUT}
            style={{ color: text }}
          />
        </PanelSearch>
        <EmojiPicker.SkinToneSelector
          emoji="👋"
          className="flex size-[3.6vh] shrink-0 cursor-pointer items-center justify-center rounded-full text-[2vh] transition duration-150 hover:brightness-125 active:scale-92"
          style={{ background: field, fontFamily: EMOJI_FONT }}
        />
      </div>

      {!search && recent.length > 0 && (
        <div className="px-[1.4vh] pb-[0.6vh]">
          <p className="pb-[0.4vh] text-[1.1vh] font-medium uppercase tracking-wide" style={{ color: muted }}>
            {lang("UI_EMOJI_RECENT")}
          </p>
          <div className="grid grid-cols-8">
            {recent.map((emoji) => (
              <button
                key={emoji}
                onClick={() => select(emoji)}
                className="flex h-[4vh] cursor-pointer items-center justify-center rounded-[0.8vh] text-[2.4vh] transition duration-150 active:scale-90"
                style={{ fontFamily: EMOJI_FONT }}
                onPointerEnter={(e) => (e.currentTarget.style.background = hover)}
                onPointerLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      <EmojiPicker.Viewport className="relative min-h-0 flex-1 overflow-y-auto px-[1.4vh] pb-[1vh] [&::-webkit-scrollbar]:hidden">
        <EmojiPicker.Loading className="absolute inset-0 flex items-center justify-center text-[1.4vh]" style={{ color: muted }}>
          {lang("UI_EMOJI_LOADING")}
        </EmojiPicker.Loading>
        <EmojiPicker.Empty className="absolute inset-0 flex items-center justify-center text-[1.4vh]" style={{ color: muted }}>
          {lang("UI_EMOJI_EMPTY")}
        </EmojiPicker.Empty>
        <EmojiPicker.List
          className="select-none pb-[0.6vh]"
          components={{
            CategoryHeader: ({ category, ...props }) => (
              <div
                {...props}
                className="flex h-[3vh] items-center text-[1.1vh] font-medium uppercase tracking-wide"
                style={{ background: bg, color: muted }}
              >
                {category.label}
              </div>
            ),
            Row: ({ children, ...props }) => (
              <div {...props} className="flex h-[4vh] scroll-my-[1vh]">
                {children}
              </div>
            ),
            Emoji: ({ emoji, ...props }) => (
              <button
                {...props}
                className={cn(
                  "flex h-[4vh] flex-1 cursor-pointer items-center justify-center rounded-[0.8vh] text-[2.4vh] transition duration-100 active:scale-90",
                  emoji.isActive && "bg-[var(--emoji-hover)]"
                )}
                style={{ ["--emoji-hover" as string]: hover, fontFamily: EMOJI_FONT }}
              >
                {emoji.emoji}
              </button>
            ),
          }}
        />
      </EmojiPicker.Viewport>
    </EmojiPicker.Root>
  );
}
