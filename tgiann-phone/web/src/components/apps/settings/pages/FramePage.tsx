import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HexColorPicker } from "react-colorful";
import { useDebouncer } from "@tanstack/react-pacer/debouncer";
import { Check } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import { FRAME_PRESETS, FRAME_TINT_LIFT } from "@/lib/frameTint";
import { setFrameColor } from "@/store/settingsSlice";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card } from "@/components/apps/settings/parts";
import Tooltip from "@/components/Tooltip";
import frameImg from "@/assets/frame.webp";

const RAINBOW =
  "conic-gradient(#ff3b30, #ff9500, #ffcc00, #34c759, #007aff, #af52de, #ff3b30)";
const FRAME_MASK = `url("${frameImg}")`;

/** Small phone in the picked color. A CSS multiply over the art: instant while the picker moves, the real frame is baked once the color settles. */
function FramePreview({ color }: { color: string }) {
  return (
    <div className="relative isolate h-[calc(var(--u)*300)] w-[calc(var(--u)*151.2)]">
      <div
        className="absolute rounded-[calc(var(--u)*17)]"
        style={{
          left: "7.84%",
          top: "3.95%",
          width: "84.31%",
          height: "92.1%",
          background:
            "radial-gradient(120% 70% at 30% 10%, #2c2c34 0%, #0b0b0e 70%)",
        }}
      />
      <img
        src={frameImg}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full select-none"
        style={color ? { filter: `brightness(${FRAME_TINT_LIFT})` } : undefined}
      />
      {color && (
        <div
          className="absolute inset-0"
          style={{
            background: color,
            mixBlendMode: "multiply",
            WebkitMaskImage: FRAME_MASK,
            WebkitMaskSize: "100% 100%",
            maskImage: FRAME_MASK,
            maskSize: "100% 100%",
          }}
        />
      )}
    </div>
  );
}

/** Settings > Phone Color: ready-made finishes and a custom color, other players see it on the phone too. */
export default function FramePage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const anim = useAnim();
  const t = useSettingsTheme();
  const sync = useSyncSettings();
  const saved = useAppSelector((s) => s.settings.frameColor);
  const [preview, setPreview] = useState(saved);
  const [pickerOpen, setPickerOpen] = useState(false);
  const preset = FRAME_PRESETS.find((p) => p.color === preview);
  const isCustom = !preset;

  const commit = (color: string) => {
    dispatch(setFrameColor(color));
    sync();
  };
  // Picker drags fire dozens of changes, the frame is baked once the color stops moving
  const committer = useDebouncer(commit, { wait: 400 });

  const choose = (color: string) => {
    committer.cancel();
    setPreview(color);
    commit(color);
  };
  const drag = (color: string) => {
    const hex = color.toUpperCase();
    setPreview(hex);
    committer.maybeExecute(hex);
  };

  return (
    <div className="flex flex-col items-center gap-[calc(var(--u)*20)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)] pt-[calc(var(--u)*8)]">
      <FramePreview color={preview} />
      <span
        className="text-[calc(var(--u)*15)] font-semibold leading-[calc(var(--u)*20)]"
        style={{ color: t.text }}
      >
        {preset
          ? lang(`UI_FRAME_${preset.id}`)
          : `${lang("UI_FRAME_CUSTOM")} ${preview}`}
      </span>
      <div className="w-full">
        <Card>
          <div className="grid grid-cols-7 justify-items-center gap-y-[calc(var(--u)*12)] py-[calc(var(--u)*14)]">
            {FRAME_PRESETS.map((p) => (
              <Swatch
                key={p.id}
                label={lang(`UI_FRAME_${p.id}`)}
                active={p === preset}
                onPress={() => choose(p.color)}
                background={
                  p.color || "linear-gradient(135deg, #e9e5dc, #a9a397)"
                }
              />
            ))}
            <Swatch
              label={lang("UI_FRAME_CUSTOM")}
              active={isCustom || pickerOpen}
              onPress={() => setPickerOpen(!pickerOpen)}
              background={isCustom ? preview : RAINBOW}
            />
          </div>
        </Card>
      </div>
      <AnimatePresence initial={false}>
        {pickerOpen && (
          <motion.div
            key="picker"
            {...anim.bankExpand}
            className="w-full overflow-hidden"
          >
            <div
              className="bank-color-picker rounded-[calc(var(--u)*14)] p-[calc(var(--u)*10)]"
              style={{ background: t.card }}
            >
              <HexColorPicker color={preview || "#E9E5DC"} onChange={drag} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Swatch({
  label,
  active,
  background,
  onPress,
}: {
  label: string;
  active: boolean;
  background: string;
  onPress: () => void;
}) {
  return (
    <Tooltip label={label} asChild>
      <button
        type="button"
        aria-label={label}
        onClick={onPress}
        className={cn(
          "flex size-[calc(var(--u)*38)] cursor-pointer items-center justify-center rounded-full border-2 p-[calc(var(--u)*2.5)] transition duration-150 hover:opacity-85 active:scale-92",
          active ? "border-[#0a84ff]" : "border-transparent",
        )}
      >
        <span
          className="flex size-full items-center justify-center rounded-full [box-shadow:inset_0_0_0_1px_rgba(255,255,255,0.12)]"
          style={{ background }}
        >
          {active && (
            <Check
              className="size-[calc(var(--u)*14)] text-white [filter:drop-shadow(0_0_2px_rgba(0,0,0,0.7))]"
              strokeWidth={3}
            />
          )}
        </span>
      </button>
    </Tooltip>
  );
}
