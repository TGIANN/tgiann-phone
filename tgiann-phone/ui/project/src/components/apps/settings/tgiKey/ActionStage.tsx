import { useEffect, useLayoutEffect, useRef } from "react";
import { animate, motion, useMotionValue } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { ACTION_META } from "@/lib/tgiKeyMeta";
import { TGI_KEY_ACTIONS } from "@/store/tgiKeyTypes";
import ActionIllustration from "@/components/apps/settings/tgiKey/ActionIllustration";

/** Drag past this share of the width (or a quick flick) turns the page. */
const TURN_SHARE = 0.18;
const FLICK_PX_PER_MS = 0.5;
/** Pull at the first / last page. */
const EDGE_RESIST = 0.3;
/** One wheel notch per page. */
const WHEEL_STEP = 30;
const WHEEL_GAP_MS = 350;

/** Swipeable pages, one per action: name, description and the illustration. Follows the pointer while dragged. */
export default function ActionStage({ index, onIndex }: { index: number; onIndex: (index: number) => void }) {
  const lang = useLang();
  const box = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const drag = useRef<{ x: number; t: number } | null>(null);
  const wheelAt = useRef(0);
  const last = TGI_KEY_ACTIONS.length - 1;

  const width = () => box.current?.offsetWidth ?? 1;

  useLayoutEffect(() => {
    x.set(-index * width());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const run = animate(x, -index * width(), { type: "spring", bounce: 0, duration: 0.45 });
    return () => run.stop();
  }, [index, x]);

  const end = (clientX: number) => {
    const from = drag.current;
    drag.current = null;
    if (!from) return;
    const dx = clientX - from.x;
    const flick = Math.abs(dx) / Math.max(1, performance.now() - from.t) > FLICK_PX_PER_MS;
    const turn = Math.abs(dx) > width() * TURN_SHARE || (flick && Math.abs(dx) > 12);
    const next = turn ? Math.min(last, Math.max(0, index + (dx < 0 ? 1 : -1))) : index;
    if (next !== index) onIndex(next);
    else void animate(x, -index * width(), { type: "spring", bounce: 0, duration: 0.35 });
  };

  return (
    <div
      ref={box}
      className="relative h-full w-full cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, t: performance.now() };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        let dx = e.clientX - drag.current.x;
        if ((index === 0 && dx > 0) || (index === last && dx < 0)) dx *= EDGE_RESIST;
        x.set(-index * width() + dx);
      }}
      onPointerUp={(e) => end(e.clientX)}
      onPointerCancel={(e) => end(e.clientX)}
      onWheel={(e) => {
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const now = performance.now();
        if (Math.abs(delta) < WHEEL_STEP || now - wheelAt.current < WHEEL_GAP_MS) return;
        wheelAt.current = now;
        onIndex(Math.min(last, Math.max(0, index + (delta > 0 ? 1 : -1))));
      }}
    >
      <motion.div className="flex h-full" style={{ x }}>
        {TGI_KEY_ACTIONS.map((action, i) => {
          const meta = ACTION_META[action];
          return (
            <div key={action} className="flex h-full w-full shrink-0 flex-col items-center px-[calc(var(--u)*32)] pt-[calc(var(--u)*28)] text-center">
              <span className="text-[calc(var(--u)*30)] leading-[calc(var(--u)*36)] font-bold text-white">{lang(meta.labelKey)}</span>
              <span className="mt-[calc(var(--u)*8)] min-h-[calc(var(--u)*40)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] text-[rgba(235,235,245,0.6)]">
                {lang(meta.descKey)}
              </span>
              <div className="flex flex-1 items-center justify-center">
                <ActionIllustration action={action} active={i === index} />
              </div>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
