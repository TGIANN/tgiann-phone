import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setHomeSearch } from "@/store/phoneSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useWallpaperGlass } from "@/hooks/useWallpaperGlass";
import { SEARCH_TOP } from "@/lib/homeGeometry";
import { SCREEN_BLEED } from "@/components/pulseGeometry";
import { glassFill } from "@/lib/wallpaperGlass";
import Tooltip from "@/components/Tooltip";

interface SearchPillProps {
  page: number;
  pageCount: number;
  showDots: boolean;
  onSelectPage?: (page: number) => void;
}

const GLASS_POS = `50% calc(var(--u) * ${-(SEARCH_TOP + SCREEN_BLEED)})`;
const RIM = "inset 0 0 0 calc(var(--u)*0.5) rgba(255,255,255,0.28), inset 0 calc(var(--u)*1) 0 rgba(255,255,255,0.35), 0 calc(var(--u)*1) calc(var(--u)*2) rgba(0,0,0,0.12)";

/** Glass capsule above the dock: "Search" opens HomeSearch; while paging it shows the page dots. */
export default function SearchPill({ page, pageCount, showDots, onSelectPage }: SearchPillProps) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const t = useLang();
  const glass = useWallpaperGlass();
  const darkInk = useAppSelector((s) => s.phone.wallpaperTone.body) === "dark";
  const ink = darkInk ? "rgba(0,0,0,0.8)" : "#ffffff";
  const idleDot = darkInk ? "rgba(0,0,0,0.3)" : "rgba(255,255,255,0.35)";
  const fill = glassFill(glass, darkInk ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.14)", darkInk ? "rgba(255,255,255,0.62)" : "rgba(38,40,46,0.6)", GLASS_POS);
  const dots = Array.from({ length: Math.max(1, pageCount) }, (_, i) => i);

  const searchContent = (
    <span className="flex items-center gap-[calc(var(--u)*4)] px-[calc(var(--u)*12)] text-[calc(var(--u)*13)] leading-none font-medium whitespace-nowrap">
      <Search className="size-[calc(var(--u)*13)] shrink-0" strokeWidth={2.4} />
      {t("UI_SEARCH")}
    </span>
  );
  const dotsSizer = <span className="block px-[calc(var(--u)*5)]" style={{ width: `calc(var(--u) * ${dots.length * 15})`, boxSizing: "content-box" }} />;

  return (
    <div className="flex justify-center">
      <div
        className="relative grid h-[calc(var(--u)*26)] min-w-[calc(var(--u)*76)] rounded-full"
        style={{ ...fill, boxShadow: RIM, color: ink }}
      >
        <span aria-hidden className="invisible col-start-1 row-start-1 flex items-center">{searchContent}</span>
        <span aria-hidden className="invisible col-start-1 row-start-1">{dotsSizer}</span>
        <AnimatePresence initial={false}>
          {showDots ? (
            <motion.div key="dots" {...anim.crossfade} className="absolute inset-0 flex items-center justify-center">
              {dots.map((i) => (
                <Tooltip key={i} label={t("UI_HOME_PAGE", i + 1)} side="top">
                  <button
                    type="button"
                    aria-label={t("UI_HOME_PAGE", i + 1)}
                    onClick={() => onSelectPage?.(i)}
                    className="group flex h-[calc(var(--u)*26)] w-[calc(var(--u)*15)] cursor-pointer items-center justify-center"
                  >
                    <span
                      className="size-[calc(var(--u)*7)] rounded-full transition-[transform,background-color,translate,scale,rotate] duration-150 group-hover:scale-125"
                      style={{ background: i === page ? ink : idleDot }}
                    />
                  </button>
                </Tooltip>
              ))}
            </motion.div>
          ) : (
            <motion.div key="search" {...anim.crossfade} className="absolute inset-0">
              <Tooltip label={t("UI_SEARCH")} side="top" className="flex size-full">
                <button
                  type="button"
                  aria-label={t("UI_SEARCH")}
                  onClick={() => dispatch(setHomeSearch(true))}
                  className="flex size-full cursor-pointer items-center justify-center rounded-full transition-[transform,background-color,translate,scale,rotate] duration-150 hover:bg-[rgba(255,255,255,0.12)] active:scale-96"
                >
                  {searchContent}
                </button>
              </Tooltip>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
