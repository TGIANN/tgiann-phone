import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  type PanInfo,
} from "motion/react";
import { X } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useAppTheme } from "@/components/appTheme";
import { usePaneSize } from "@/lib/paneSize";
import { cn } from "@/lib/utils";
import { rubberBand } from "@/lib/rubberBand";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Sheet height in u; omit for content height. */
  height?: number;
  /** Title row with a close button on the right. */
  title?: string;
  /** Extra row pinned under the title. */
  header?: ReactNode;
  /** Registered app theme key (see appTheme); the phone's settings colors by default. */
  theme?: string;
  /** Solid card color, overrides the theme's. */
  background?: string;
  /** Scrim darkness (0-1). */
  scrim?: number;
  /** Tailwind z class for the whole layer. */
  zClass?: string;
  /** Drag the card down to dismiss. */
  draggable?: boolean;
  className?: string;
  /** Marks the stack's own modal is up: used by callers that stack sheets. */
  onExitComplete?: () => void;
}

export const SHEET_TITLE_H = 60;
const DRAG_CLOSE_OFFSET = 90;
const DRAG_CLOSE_VELOCITY = 600;
/** Pull-down rubber band; the card cannot be pulled up. */
const DRAG_ELASTIC = 0.5;

/**
 * bottom sheet (medium detent): solid card rising from the bottom over a
 * fading scrim, dismissed by the scrim, the close button, or dragging it down.
 * The caller renders the body; scrolling bodies use VirtualList inside.
 */
export default function Sheet({
  open,
  onClose,
  children,
  height,
  title,
  header,
  theme,
  background,
  scrim = 0.4,
  zClass = "z-30",
  draggable = true,
  className,
  onExitComplete,
}: SheetProps) {
  const anim = useAnim();
  const t = useAppTheme(theme);
  const bg = background ?? t.bg;
  // Rendered at the phone screen root: a sheet opened from a scrolling page must not scroll with it
  const pane = usePaneSize();
  const root =
    typeof document === "undefined"
      ? null
      : ((pane.split ? document.querySelector<HTMLElement>(`[data-pane="${pane.appId}"]`) : null) ??
        document.querySelector<HTMLElement>(".phone-screen"));
  const y = useMotionValue(0);
  const panFrom = useRef(0);
  /** The pan began on a control that drags sideways (a slider): the sheet stays put. */
  const panBlocked = useRef(false);

  const onPanStart = (event: PointerEvent) => {
    panBlocked.current = event.target instanceof Element && event.target.closest("[data-sheet-nodrag]") !== null;
    if (panBlocked.current) return;
    y.stop();
    panFrom.current = y.get();
  };

  const onPanEnd = (_: unknown, info: PanInfo) => {
    if (panBlocked.current) return;
    if (
      info.offset.y > DRAG_CLOSE_OFFSET ||
      info.velocity.y > DRAG_CLOSE_VELOCITY
    )
      onClose();
    else animate(y, 0, anim.dragRelease(info.velocity.y));
  };

  const sheet = (
    <AnimatePresence onExitComplete={onExitComplete}>
      {open && (
        <div key="sheet" className={cn("absolute inset-0", zClass)}>
          {/* Scrim is a sibling of the card: an animated ancestor opacity stalls backdrop blur inside the sheet */}
          <motion.div
            {...anim.scrim}
            className="absolute inset-0"
            style={{ background: `rgba(0,0,0,${scrim})` }}
            onClick={onClose}
          />
          <motion.div
            {...anim.sheetUp}
            className="pointer-events-none absolute inset-x-0 bottom-0"
            style={{
              height:
                height !== undefined ? `calc(var(--u) * ${height})` : undefined,
            }}
          >
            <motion.div
              onPanStart={draggable ? onPanStart : undefined}
              onPan={
                draggable
                  ? (_, info) =>
                      !panBlocked.current &&
                      y.set(
                        rubberBand(
                          panFrom.current + info.offset.y,
                          0,
                          0,
                          0,
                          DRAG_ELASTIC,
                        ),
                      )
                  : undefined
              }
              onPanEnd={draggable ? onPanEnd : undefined}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "pointer-events-auto relative overflow-hidden rounded-t-[calc(var(--u)*24)] [contain:layout_paint]",
                height !== undefined && "h-full",
                pane.large && "mx-auto w-[calc(var(--u)*460)]",
                className,
              )}
              style={{
                y,
                touchAction: draggable ? "pan-x" : undefined,
                background: bg,
              }}
            >
              {(title !== undefined || header) && (
                <div
                  className="absolute inset-x-0 top-0 z-10"
                  style={{ background: bg }}
                >
                  {title !== undefined && (
                    <div
                      className="flex items-center justify-between px-[calc(var(--u)*16)]"
                      style={{ height: `calc(var(--u) * ${SHEET_TITLE_H})` }}
                    >
                      <span className="w-[calc(var(--u)*36)]" />
                      <span
                        className="truncate text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-semibold"
                        style={{ color: t.text }}
                      >
                        {title}
                      </span>
                      <button
                        onClick={onClose}
                        className="flex size-[calc(var(--u)*36)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-70 active:scale-92"
                        style={{ background: t.button, color: t.text }}
                      >
                        <X
                          className="w-[calc(var(--u)*18)]"
                          strokeWidth={2.2}
                        />
                      </button>
                    </div>
                  )}
                  {header}
                </div>
              )}
              {children}
            </motion.div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
  return root ? createPortal(sheet, root) : sheet;
}
