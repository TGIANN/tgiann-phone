import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { useDragScroll } from "@/hooks/useDragScroll";
import AppIcon from "@/components/appIcons/AppIcon";
import { useCategoryLabel, useCategoryRank, useDescription } from "@/components/apps/appmarket/appMarketData";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import FeatureCard from "@/components/apps/appmarket/tiles/FeatureCard";
import type { PhoneAppEntry } from "@/types/apps";

/** Icon, name and developer (Figma 249:20537). */
export function DetailHead({ app, t }: { app: PhoneAppEntry; t: StoreTheme }) {
  return (
    <div className="flex items-center gap-[calc(var(--u)*12)]">
      <AppIcon appId={app.id} className="size-[calc(var(--u)*64)] shrink-0 rounded-[calc(var(--u)*10)]" />
      <div className="flex min-w-0 flex-col gap-[calc(var(--u)*2)]">
        <p className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
          {app.label}
        </p>
        {app.developer && (
          <p className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
            {app.developer}
          </p>
        )}
      </div>
    </div>
  );
}

/** Screenshots, or one icon card for apps without any (Figma 249:11575). */
export function DetailCarousel({ app }: { app: PhoneAppEntry }) {
  const { ref, handlers, dragging } = useDragScroll<HTMLDivElement>();
  const images = app.images ?? [];
  const single = images.length < 2;
  return (
    <div ref={ref} {...handlers} className="-mx-[calc(var(--u)*16)] flex gap-[calc(var(--u)*8)] overflow-x-auto px-[calc(var(--u)*16)] [&::-webkit-scrollbar]:hidden" style={{ scrollSnapType: dragging ? "none" : "x mandatory", scrollPaddingLeft: "calc(var(--u) * 16)" }}>
      {(images.length ? images : [undefined]).map((image, i) => (
        <div key={image ?? i} className={single ? "w-full shrink-0" : "w-[calc(var(--u)*334)] shrink-0"} style={{ scrollSnapAlign: "start" }}>
          <FeatureCard app={app} image={image} className="h-[calc(var(--u)*166)] w-full" />
        </div>
      ))}
    </div>
  );
}

/** "About this app": description clamped to two lines, the arrow expands it (Figma 249:20568). */
export function DetailAbout({ app, t }: { app: PhoneAppEntry; t: StoreTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const text = useDescription()(app);
  const [open, setOpen] = useState(false);
  if (!text) return null;
  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)]">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex cursor-pointer items-center justify-between transition duration-150 hover:opacity-75">
        <span className="text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-medium" style={{ color: t.text }}>
          {lang("UI_APPMARKET_ABOUT")}
        </span>
        <motion.span initial={false} animate={{ rotate: open ? 90 : 0 }} transition={anim.socialThumb.transition} className="flex">
          <ArrowRight className="size-[calc(var(--u)*24)]" strokeWidth={1.6} style={{ color: t.text }} />
        </motion.span>
      </button>
      <p className={open ? "text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] break-words whitespace-pre-line" : "line-clamp-2 text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] break-words"} style={{ color: t.muted }}>
        {text}
      </p>
    </div>
  );
}

const CHIP = "flex h-[calc(var(--u)*36)] items-center rounded-full border px-[calc(var(--u)*16)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] whitespace-nowrap transition duration-150";

/** "#N in <category>" and the category chip (Figma 249:20574); both open the category. */
export function DetailChips({ app, t }: { app: PhoneAppEntry; t: StoreTheme }) {
  const lang = useLang();
  const label = useCategoryLabel()(app.category);
  const rank = useCategoryRank(app);
  if (!app.category) return null;
  const open = () => storeNav.push({ kind: "category", category: app.category ?? "other", game: !!app.game });
  return (
    <div className="flex flex-col items-start gap-[calc(var(--u)*12)]">
      {rank !== null && (
        <button type="button" onClick={open} className={`${CHIP} cursor-pointer hover:opacity-75`} style={{ borderColor: t.border, color: t.muted }}>
          {lang("UI_APPMARKET_RANK_IN", rank, label)}
        </button>
      )}
      <button type="button" onClick={open} className={`${CHIP} cursor-pointer hover:opacity-75`} style={{ borderColor: t.border, color: t.muted }}>
        {label}
      </button>
    </div>
  );
}
