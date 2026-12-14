import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import { AppIconView } from "@/components/appIcons/AppIcon";
import type { IconLook } from "@/components/appIcons/iconPaint";
import type { IconVariant } from "@/store/settingsSlice";
import type { GalleryTheme } from "@/components/home/widgetGallery/galleryTheme";

export type IconStyleChoice = "default" | "dark" | "clear" | "tinted";

interface IconStyleRowProps {
  value: IconStyleChoice;
  variant: IconVariant;
  tint: string;
  labels: Record<IconStyleChoice, string>;
  theme: GalleryTheme;
  onChange: (value: IconStyleChoice) => void;
}

const CHOICES: IconStyleChoice[] = ["default", "dark", "clear", "tinted"];
const PREVIEW_APP = "messages";

function previewLook(choice: IconStyleChoice, variant: IconVariant): IconLook {
  if (choice === "clear" || choice === "tinted") return `${choice}-${variant}`;
  return choice;
}

/** Default / Dark / Clear / Tinted picker: one live icon preview per style over a sliding selection card. */
export default function IconStyleRow({ value, variant, tint, labels, theme, onChange }: IconStyleRowProps) {
  const anim = useAnim();
  const index = CHOICES.indexOf(value);

  return (
    <div role="radiogroup" className="relative flex rounded-[calc(var(--u)*20)] p-[calc(var(--u)*4)]" style={{ background: theme.segmented.track }}>
      <motion.span
        aria-hidden
        className="absolute inset-y-[calc(var(--u)*4)] left-[calc(var(--u)*4)] rounded-[calc(var(--u)*16)] shadow-[0_calc(var(--u)*2)_calc(var(--u)*8)_rgba(0,0,0,0.12)]"
        style={{ width: `calc((100% - var(--u) * 8) / ${CHOICES.length})`, background: theme.segmented.thumb }}
        initial={false}
        animate={{ x: `${index * 100}%` }}
        transition={anim.homeCustomize.thumb}
      />
      {CHOICES.map((choice) => {
        const active = choice === value;
        return (
          <button
            key={choice}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(choice)}
            className={cn(
              "relative flex h-[calc(var(--u)*92)] min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*16)] outline-none transition-opacity duration-150 active:opacity-70",
              !active && "hover:opacity-80"
            )}
          >
            <span className="relative size-[calc(var(--u)*46)] overflow-hidden rounded-[22.5%]" style={{ background: choice === "clear" ? "linear-gradient(160deg, #6d8fb8 0%, #3b4d6b 100%)" : undefined }}>
              <AppIconView appId={PREVIEW_APP} look={previewLook(choice, variant)} tint={tint} className="size-full" />
            </span>
            <span className="truncate text-[calc(var(--u)*13)] leading-none font-semibold" style={{ color: active ? theme.segmented.activeText : theme.segmented.text }}>
              {labels[choice]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
