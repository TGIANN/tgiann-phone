import { useEffect, useLayoutEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { closeEmojiPicker, pickEmojiMedia } from "@/lib/emojiPicker";
import { setEmojiPickerTab } from "@/store/phoneSlice";
import type { EmojiTab as EmojiTabId } from "@/store/phoneTypes";
import TgiAvatarStickers from "@/components/chat/TgiAvatarStickers";
import EmojiTab from "@/components/emojiPanel/EmojiTab";
import GiphyTab from "@/components/emojiPanel/GiphyTab";
import { EMOJI_FONT, panelColors } from "@/components/emojiPanel/panelColors";

interface Placement {
  side: "left" | "right";
  /** CSS px from the screen edge on the picker's side. */
  edge: number;
  bottom: number;
}

const TAB_LABEL: Record<EmojiTabId, string> = { emoji: "UI_EMOJI_TAB", tgiAvatar: "UI_TGI_AVATAR_TITLE", gif: "UI_GIF_GIFS", sticker: "UI_GIF_STICKERS" };

/** Picker sits beside the phone, on whichever side has more room. */
function placeBesidePhone(): Placement | null {
  const root = document.querySelector<HTMLElement>(".phone-root");
  if (!root) return null;
  const rect = root.getBoundingClientRect();
  const gap = window.innerHeight * 0.02;
  const bottom = Math.max(window.innerHeight * 0.02, window.innerHeight - rect.bottom);
  return rect.left > window.innerWidth - rect.right
    ? { side: "left", edge: window.innerWidth - rect.left + gap, bottom }
    : { side: "right", edge: rect.right + gap, bottom };
}

/** Game-wide emoji panel (outside the phone frame, vh units). One instance, every text field opens it through
 *  lib/emojiPicker; chats also get the TGI Avatar, GIF and sticker tabs, which send a card. */
export default function EmojiPickerPanel() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const open = useAppSelector((s) => s.phone.emojiPickerOpen);
  const tabs = useAppSelector((s) => s.phone.emojiPickerTabs);
  const tab = useAppSelector((s) => s.phone.emojiPickerTab);
  const phoneOpen = useAppSelector((s) => s.phone.open);
  const activeApp = useAppSelector((s) => s.phone.activeApp);
  const lockState = useAppSelector((s) => s.phone.lockState);
  const colors = panelColors(useAppSelector((s) => s.settings.theme) === "dark");
  const [placement, setPlacement] = useState<Placement | null>(null);
  const shown: EmojiTabId[] = [...(tabs.emoji ? (["emoji"] as const) : []), ...(tabs.media ? (["tgiAvatar", "gif", "sticker"] as const) : [])];

  // The field that opened the picker is gone with its screen
  useEffect(() => {
    if (!open || !phoneOpen || lockState !== "unlocked") return;
    return closeEmojiPicker;
  }, [open, phoneOpen, lockState, activeApp]);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => setPlacement(placeBesidePhone());
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  // Click anywhere else (phone, game view) dismisses; the trigger button toggles
  // itself and the field being typed into keeps the panel up
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (target?.closest("[data-emoji-panel]") || target?.closest("[data-emoji-trigger]") || target?.closest("[data-emoji-keep]")) return;
      closeEmojiPicker();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  return (
    <AnimatePresence>
      {open && placement && (
        <motion.div
          key="emojipanel"
          data-emoji-panel
          {...anim.menuPop}
          className="pointer-events-auto absolute z-30 flex h-[46vh] w-[36vh] flex-col overflow-hidden rounded-[1.6vh] border border-white/10 shadow-[0_1vh_4vh_rgba(0,0,0,0.5)]"
          style={{
            background: colors.bg,
            color: colors.text,
            bottom: placement.bottom,
            [placement.side === "left" ? "right" : "left"]: placement.edge,
            transformOrigin: placement.side === "left" ? "bottom right" : "bottom left",
            ["--frimousse-emoji-font" as string]: EMOJI_FONT,
            // Outside .phone-root: the phone's design unit for the u sized parts inside (GIF grid, TGI Avatar stickers)
            ["--u" as string]: "calc(75vh / 844)",
          }}
        >
          {shown.length > 1 && (
            <div role="tablist" className="mx-[1.4vh] mt-[1.4vh] flex h-[3.4vh] shrink-0 rounded-full p-[0.3vh]" style={{ background: colors.field }}>
              {shown.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => dispatch(setEmojiPickerTab(id))}
                  className="min-w-0 flex-1 cursor-pointer truncate rounded-full px-[0.4vh] text-[1.15vh] font-semibold transition-colors duration-150"
                  style={{ background: tab === id ? "#0089ff" : "transparent", color: tab === id ? "#ffffff" : colors.muted }}
                >
                  {lang(TAB_LABEL[id])}
                </button>
              ))}
            </div>
          )}
          {tab === "emoji" && <EmojiTab colors={colors} />}
          {tab === "tgiAvatar" && (
            <div className="relative min-h-0 flex-1">
              <TgiAvatarStickers paddingStart={14} onPick={(code) => pickEmojiMedia("sticker", code)} />
            </div>
          )}
          {(tab === "gif" || tab === "sticker") && <GiphyTab key={tab} kind={tab} colors={colors} />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
