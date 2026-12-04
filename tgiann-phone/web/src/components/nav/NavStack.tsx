import { useMemo, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { NAV_DIM, MODAL_BEHIND_DIM } from "@/lib/anim/system";
import { cn } from "@/lib/utils";
import { PaneSizeContext, usePaneSize, type PaneSize } from "@/lib/paneSize";
import { useAppTheme } from "@/components/appTheme";

/** Width of the list column of a large window, in u. */
const LIST_W = 360;

export interface NavScreen {
  key: string;
  node: ReactNode;
}

interface NavStackProps {
  /** Root screen (tab content, list...). */
  children: ReactNode;
  /** Pushed screens, bottom to top. Each one slides in from the right; the one below parallaxes away. */
  screens?: NavScreen[];
  /** Full-height modal riding over everything; the stack scales back behind it. */
  modal?: ReactNode | null;
  modalKey?: string;
  className?: string;
  /** Painted behind the scaled-back stack while a modal is up. */
  modalBg?: string;
}

const EDGE_SHADOW =
  "calc(var(--u) * -4) 0 calc(var(--u) * 16) rgba(0,0,0,0.18)";

/**
 * navigation container. Push = child from the right + parent parallax and
 * dim; pop reverses. Modal = child from the bottom + the whole stack scales
 * back, rounds and dims (page sheet). Screens are plain `absolute inset-0`
 * content: this component owns every transition.
 */
export default function NavStack(props: NavStackProps) {
  const pane = usePaneSize();
  return pane.large ? <WideNavStack {...props} pane={pane} /> : <PhoneNavStack {...props} />;
}

/** Large window: the root screen takes the whole window; a pushed screen opens beside it and the root becomes the list column. */
function WideNavStack({ children, screens = [], modal = null, modalKey = "modal", className, modalBg = "#000000", pane }: NavStackProps & { pane: PaneSize }) {
  const anim = useAnim();
  const theme = useAppTheme();
  const modalUp = modal !== null && modal !== undefined;
  const hasDetail = screens.length > 0;
  const listPane = useMemo(() => ({ ...pane, w: hasDetail ? LIST_W : pane.w, large: false }), [pane, hasDetail]);
  const detailPane = useMemo(() => ({ ...pane, w: pane.w - LIST_W, large: false }), [pane]);

  return (
    <div className={cn("absolute inset-0 overflow-hidden", className)} style={{ background: modalUp ? modalBg : undefined }}>
      <motion.div className="absolute inset-0 overflow-hidden" initial={false} animate={modalUp ? anim.modalBehind.covered : anim.modalBehind.top}>
        <PaneSizeContext.Provider value={listPane}>
          <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: hasDetail ? `calc(var(--u) * ${LIST_W})` : "100%", "--screen-w": `calc(var(--u) * ${listPane.w})` } as React.CSSProperties}>
            {children}
          </div>
        </PaneSizeContext.Provider>
        <div className={cn("absolute inset-y-0 right-0 overflow-hidden", hasDetail ? "border-l border-[rgba(128,128,128,0.2)]" : "pointer-events-none")} style={{ left: `calc(var(--u) * ${LIST_W})`, background: hasDetail ? theme.bg : undefined }}>
          <PaneSizeContext.Provider value={detailPane}>
            <AnimatePresence initial={false}>
              {screens.map((screen, i) => (
                <motion.div key={screen.key} {...anim.navPush} animate={i === screens.length - 1 ? anim.navBehind.top : anim.navBehind.covered} className="absolute inset-0">
                  {screen.node}
                </motion.div>
              ))}
            </AnimatePresence>
          </PaneSizeContext.Provider>
        </div>
      </motion.div>
      <AnimatePresence initial={false}>
        {modalUp && (
          <motion.div key={modalKey} {...anim.modalCover} className="absolute inset-0 z-30 overflow-hidden rounded-t-[calc(var(--u)*24)] [contain:layout_paint]">
            {modal}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PhoneNavStack({
  children,
  screens = [],
  modal = null,
  modalKey = "modal",
  className,
  modalBg = "#000000",
}: NavStackProps) {
  const anim = useAnim();
  const pushed = screens.length > 0;
  const modalUp = modal !== null && modal !== undefined;

  return (
    <div
      className={cn("absolute inset-0 overflow-hidden", className)}
      style={{ background: modalUp ? modalBg : undefined }}
    >
      <motion.div
        className="absolute inset-0 overflow-hidden"
        initial={false}
        animate={modalUp ? anim.modalBehind.covered : anim.modalBehind.top}
      >
        <motion.div
          className="absolute inset-0"
          initial={false}
          animate={pushed ? anim.navBehind.covered : anim.navBehind.top}
        >
          {children}
        </motion.div>
        <motion.div
          className="pointer-events-none absolute inset-0 bg-black"
          initial={false}
          animate={{ opacity: pushed ? NAV_DIM : 0 }}
          transition={anim.navBehind.top.transition}
        />
        {/* Screens already open when the stack mounts (app reopened from the background) appear in place */}
        <AnimatePresence initial={false}>
          {screens.map((screen, i) => {
            const top = i === screens.length - 1;
            return (
              <motion.div
                key={screen.key}
                {...anim.navPush}
                animate={top ? anim.navBehind.top : anim.navBehind.covered}
                className="absolute inset-0"
                style={{ boxShadow: EDGE_SHADOW }}
              >
                {screen.node}
                <motion.div
                  className="pointer-events-none absolute inset-0 bg-black"
                  initial={false}
                  animate={{ opacity: top ? 0 : NAV_DIM }}
                  transition={anim.navBehind.top.transition}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
        <motion.div
          className="pointer-events-none absolute inset-0 bg-black"
          initial={false}
          animate={{ opacity: modalUp ? MODAL_BEHIND_DIM : 0 }}
          transition={anim.modalBehind.top.transition}
        />
      </motion.div>
      <AnimatePresence initial={false}>
        {modalUp && (
          <motion.div
            key={modalKey}
            {...anim.modalCover}
            className="absolute inset-0 z-30 overflow-hidden rounded-t-[calc(var(--u)*24)] [contain:layout_paint]"
          >
            {modal}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
