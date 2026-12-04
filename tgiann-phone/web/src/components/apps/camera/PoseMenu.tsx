import { useEffect, useRef, useState } from "react";
import VirtualList from "@/components/VirtualList";
import { TgiGlass } from "@/components/glass/TgiGlass";
import { EMOJI_FONT } from "@/components/emojiPanel/panelColors";
import { useLang } from "@/hooks/useLang";
import { pickPose, poseLabel, usePose } from "@/lib/cameraPose";
import { cn } from "@/lib/utils";

/** The emoji of each pose ("" = the default pose); Unicode 11 at most, so Windows 10's emoji font draws them all. */
const POSE_ICON: Record<string, string> = {
  "": "🤳",
  peace: "✌️",
  thumbs_up: "👍",
  wave: "👋",
  heart: "❤️",
  kiss: "😘",
  finger_heart: "💗",
  ok: "👌",
  rock: "🤘",
  point: "👉",
  point_up: "☝️",
  frame: "🖼️",
  call_me: "🤙",
  shush: "🤫",
  chin: "🤔",
  cute: "🥰",
  cover_mouth: "😮",
  facepalm: "🤦",
  laugh: "😂",
  shrug: "🤷",
  salute: "🎖️",
  flex: "💪",
  fist_pump: "✊",
  behind_head: "😌",
  eye_peace: "😜",
  cool: "😎",
};

/** Vertical, scrolling selfie pose menu: an emoji and a name per pose, the picked one on white. Opens on the picked
 *  pose. `compact` is the video call size; the parent gives the height. */
export default function PoseMenu({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const t = useLang();
  const { pose, poses } = usePose();
  const items = ["", ...poses];
  const scrollToIndex = useRef<((index: number) => void) | null>(null);
  // opens on the pose picked at the time, later picks do not scroll
  const [openIndex] = useState(() => items.indexOf(pose));

  useEffect(() => {
    if (openIndex > 0) scrollToIndex.current?.(openIndex);
  }, [openIndex]);

  return (
    <TgiGlass
      blur={10}
      rim
      // the camera page turns the view on a drag and zooms on the wheel: both stay with the menu here
      onPointerDown={(e: React.PointerEvent) => e.stopPropagation()}
      onWheel={(e: React.WheelEvent) => e.stopPropagation()}
      className={cn(
        "flex flex-col overflow-hidden bg-black/45",
        compact
          ? "w-[calc(var(--u)*60)] rounded-[calc(var(--u)*16)]"
          : "w-[calc(var(--u)*72)] rounded-[calc(var(--u)*20)]",
        className,
      )}
    >
      <VirtualList
        items={items}
        getItemKey={(name) => name || "none"}
        estimateSize={compact ? 54 : 66}
        gap={compact ? 4 : 6}
        paddingStart={compact ? 6 : 10}
        paddingEnd={compact ? 6 : 10}
        scrollToIndexRef={scrollToIndex}
        className="min-h-0 flex-1"
        renderItem={(name) => {
          const picked = name === pose;
          return (
            <button
              type="button"
              aria-pressed={picked}
              onClick={() => void pickPose(name)}
              className="group flex w-full cursor-pointer flex-col items-center gap-[calc(var(--u)*3)] px-[calc(var(--u)*4)]"
            >
              <span
                className={cn(
                  "flex items-center justify-center rounded-full leading-none transition duration-150",
                  compact
                    ? "size-[calc(var(--u)*34)] text-[calc(var(--u)*17)]"
                    : "size-[calc(var(--u)*44)] text-[calc(var(--u)*22)]",
                  picked ? "bg-white" : "bg-white/10 group-hover:bg-white/20",
                )}
                style={{ fontFamily: EMOJI_FONT }}
              >
                {POSE_ICON[name] ?? "🙂"}
              </span>
              <span
                className={cn(
                  "line-clamp-2 w-full text-center font-semibold leading-tight transition-colors duration-150",
                  compact ? "text-[calc(var(--u)*9)]" : "text-[calc(var(--u)*10)]",
                  picked ? "text-white" : "text-white/70",
                )}
              >
                {t(poseLabel(name))}
              </span>
            </button>
          );
        }}
      />
    </TgiGlass>
  );
}
