import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { fetchNui } from "@/lib/nui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  removeGalleryItems,
  setFullscreenItem,
  stepFullscreen,
} from "@/store/gallerySlice";
import { useLang } from "@/hooks/useLang";
import ZoomableImage from "@/components/media/ZoomableImage";
import { resetZoomHintForViewer } from "@/components/media/useZoomHint";
import infoIcon from "@/assets/gallery/info.svg";
import downloadIcon from "@/assets/gallery/download.svg";
import trashIcon from "@/assets/gallery/trashfill.svg";
import exitIcon from "@/assets/gallery/exit.svg";
import { copyText } from "@/lib/clipboard";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { TgiGlass } from "@/components/glass/TgiGlass";
import { calendarLocale } from "@/components/apps/calendar/calendarFormat";

/** Game-wide media viewer (outside the phone frame) — Figma full_image, vh units. */
export default function MediaFullscreen() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const t = useLang();
  const item = useAppSelector((s) => s.gallery.fullscreenItem);
  const count = useAppSelector((s) => s.gallery.fullscreenItems.length);
  const index = useAppSelector((s) => s.gallery.fullscreenIndex);
  const [copied, setCopied] = useState(false);
  const close = () => dispatch(setFullscreenItem(null));
  // Chat photos carry negative ids: viewable, not deletable
  const deletable = item !== null && item.id > 0;
  const open = item !== null;

  useEffect(() => {
    if (open) resetZoomHintForViewer();
  }, [open]);

  useHomeEscape(() => {
    if (!open) return false;
    close();
    return true;
  });

  useEffect(() => {
    if (!item || count < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") dispatch(stepFullscreen(-1));
      if (e.key === "ArrowRight") dispatch(stepFullscreen(1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, count, dispatch]);

  const copyLink = () => {
    if (!item) return;
    copyText(item.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const deleteItem = () => {
    if (!item) return;
    fetchNui("galleryDelete", { ids: [item.id] }, { mockData: true }).catch(
      () => {},
    );
    dispatch(removeGalleryItems([item.id]));
    close();
  };

  const created = item ? new Date(item.createdAt) : null;
  const dateLabel =
    created?.toLocaleDateString(calendarLocale(), {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }) ?? "";
  const timeLabel =
    created?.toLocaleTimeString(calendarLocale(), {
      hour: "2-digit",
      minute: "2-digit",
    }) ?? "";

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="mediafullscreen"
          className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[rgba(0,0,0,0.6)]"
          {...anim.scrim}
          onClick={close}
        >
          {/* ESC to close */}
          <div
            className="absolute right-[2.8vh] top-[2.8vh] flex items-center gap-[1vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[1.3vh] text-white/70">
              <span className="font-extrabold text-white">ESC</span>{" "}
              {t("UI_GAL_ESC_CLOSE")}
            </p>
            <button
              onClick={close}
              className="flex size-[4.4vh] cursor-pointer items-center justify-center rounded-full bg-[rgba(0,0,0,0.6)] transition duration-150 hover:bg-black/80 active:opacity-70"
            >
              <img
                src={exitIcon}
                alt=""
                className="w-[2vh] select-none"
                draggable={false}
              />
            </button>
          </div>

          <div
            className="flex flex-col gap-[1.85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Info + actions row, aligned to the media card edges */}
            <div className="flex items-end justify-between">
              <div
                className="flex items-center gap-[1.1vh]"
                style={
                  item.createdAt > 0 ? undefined : { visibility: "hidden" }
                }
              >
                <TgiGlass
                  as="span"
                  blur="1vh"
                  rim
                  className={`flex size-[3.15vh] items-center justify-center rounded-[0.56vh] bg-[rgba(255,255,255,0.14)]`}
                >
                  <img
                    src={infoIcon}
                    alt=""
                    className="w-[2.2vh] select-none"
                    draggable={false}
                  />
                </TgiGlass>
                <div className="grid grid-cols-[auto_auto] items-center gap-x-[1.6vh] gap-y-[0.7vh] text-[1.2vh] leading-[1.5vh] font-medium uppercase">
                  <span className="text-white">{t("UI_GAL_DATE")}</span>
                  <span className="text-white/60">{dateLabel}</span>
                  <span className="text-white">{t("UI_GAL_TIME")}</span>
                  <span className="text-white/60">{timeLabel}</span>
                </div>
              </div>
              <div className="flex items-center gap-[0.9vh]">
                <button
                  onClick={copyLink}
                  className="flex h-[3vh] cursor-pointer items-center gap-[0.7vh] rounded-full px-[1.2vh] transition duration-150 hover:bg-white/10 active:opacity-70"
                  style={{
                    background: copied ? "#34c759" : "rgba(255,255,255,0.05)",
                  }}
                >
                  <img
                    src={downloadIcon}
                    alt=""
                    className="w-[1.85vh] select-none"
                    draggable={false}
                  />
                  <span className="text-[1.3vh] font-medium text-white">
                    {copied ? t("UI_GAL_COPIED") : t("UI_GAL_COPY_LINK")}
                  </span>
                </button>
                {deletable && (
                  <button
                    onClick={deleteItem}
                    className="flex size-[3vh] cursor-pointer items-center justify-center rounded-full bg-[rgba(255,255,255,0.05)] transition duration-150 hover:bg-white/10 active:opacity-70"
                  >
                    <img
                      src={trashIcon}
                      alt=""
                      className="w-[1.5vh] select-none"
                      draggable={false}
                    />
                  </button>
                )}
              </div>
            </div>

            {/* Media card — portrait shots keep the phone-screen crop, landscape stays natural */}
            <div className="relative flex items-center justify-center">
              {count > 1 && (
                <button
                  onClick={() => dispatch(stepFullscreen(-1))}
                  className="absolute -left-[7vh] flex size-[5vh] cursor-pointer items-center justify-center rounded-full bg-[rgba(0,0,0,0.6)] text-white transition duration-150 hover:bg-black/80 active:opacity-70"
                >
                  <ChevronLeft className="w-[2.6vh]" strokeWidth={2.2} />
                </button>
              )}
              {item.type === "image" ? (
                <ZoomableImage
                  key={item.id}
                  url={item.url}
                  orientation={item.orientation}
                  hasArrows={count > 1}
                />
              ) : (
                <video
                  src={item.url}
                  className="max-h-[62vh] max-w-[90vw] rounded-[1.85vh]"
                  controls
                  autoPlay
                />
              )}
              {count > 1 && (
                <>
                  <button
                    onClick={() => dispatch(stepFullscreen(1))}
                    className="absolute -right-[7vh] flex size-[5vh] cursor-pointer items-center justify-center rounded-full bg-[rgba(0,0,0,0.6)] text-white transition duration-150 hover:bg-black/80 active:opacity-70"
                  >
                    <ChevronRight className="w-[2.6vh]" strokeWidth={2.2} />
                  </button>
                  <span className="pointer-events-none absolute -bottom-[3.4vh] rounded-full bg-[rgba(0,0,0,0.6)] px-[1.4vh] py-[0.4vh] text-[1.3vh] font-medium text-white">
                    {index + 1} / {count}
                  </span>
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
