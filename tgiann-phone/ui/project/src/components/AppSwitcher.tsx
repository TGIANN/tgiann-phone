import { useRef, useState } from "react";
import { animate, motion, useMotionValue, type PanInfo } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openApp, removeRecentApp, setAppSwitcher } from "@/store/phoneSlice";
import { getAppMeta } from "@/lib/apps";
import { APP_SCREENS } from "@/lib/appScreens";
import { AppPreviewContext } from "@/lib/appPreview";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useDragScroll } from "@/hooks/useDragScroll";
import { cn } from "@/lib/utils";
import { uPx } from "@/lib/phoneUnits";
import { rubberBand } from "@/lib/rubberBand";
import { useBlurFx } from "@/hooks/useBlurFx";
import { useSwitcherAutoClose } from "@/components/useSwitcherAutoClose";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";
import { TgiGlass } from "@/components/glass/TgiGlass";

/** A backdrop tap right after a card fling is muscle-memory spill — ignore it. */
const CLOSE_COOLDOWN_MS = 600;

const KILL_OFFSET = 90;
const KILL_VELOCITY = 600;
/** Rubber band of the kill swipe: loose upwards, stiff downwards. */
const ELASTIC_UP = 0.8;
const ELASTIC_DOWN = 0.1;
/** Card width in design units — height follows the real screen ratio. */
const CARD_W = 200;
const CARD_H = (CARD_W * 844) / 390;
const SCALE = CARD_W / 390;
/** Label row plus its gap above the preview, in design units. */
const CARD_HEAD = 32;

interface SwitcherCardProps {
  appId: string;
  onOpen: () => void;
  onKilled: () => void;
  /** Called on every drag release so the backdrop can arm its close cooldown. */
  onInteract: () => void;
  /** "Close all" pressed: the card flies off like a swipe-up kill. */
  closing: boolean;
}

function SwitcherCard({
  appId,
  onOpen,
  onKilled,
  onInteract,
  closing,
}: SwitcherCardProps) {
  const anim = useAnim();
  const app = getAppMeta(appId);
  const AppScreen = APP_SCREENS[appId];
  const [swiped, setSwiped] = useState(false);
  const killed = swiped || closing;
  const wasDragged = useRef(false);
  const downPos = useRef<{ x: number; y: number } | null>(null);
  const y = useMotionValue<number | string>(0);
  // Vertical pans move the card, horizontal ones belong to the strip scroll
  const vertical = useRef(false);
  const panFrom = useRef(0);

  const onPanStart = (_: unknown, info: PanInfo) => {
    vertical.current = Math.abs(info.offset.y) >= Math.abs(info.offset.x);
    if (!vertical.current) return;
    const from = y.get();
    y.stop();
    panFrom.current =
      typeof from === "number"
        ? from
        : (parseFloat(from) / 100) * (CARD_H + CARD_HEAD) * uPx();
    onInteract();
  };

  const onPanEnd = (_: unknown, info: PanInfo) => {
    if (!vertical.current) return;
    vertical.current = false;
    onInteract();
    wasDragged.current = Math.abs(info.offset.y) > 4;
    if (-info.offset.y > KILL_OFFSET || -info.velocity.y > KILL_VELOCITY)
      setSwiped(true);
    else animate(y, 0, anim.dragRelease(info.velocity.y));
  };

  return (
    // Fixed-width cell keeps the strip a clean single row — flex layout must
    // never see the drag/kill transforms, those live on the inner layer
    <div
      className="shrink-0 snap-center"
      style={{ width: `calc(var(--u) * ${CARD_W})` }}
    >
      <motion.div
        {...anim.notifCard}
        animate={
          killed
            ? anim.switcherKill(-1.2 * (CARD_H + CARD_HEAD) * uPx())
            : anim.notifCard.animate
        }
        onAnimationComplete={() => {
          if (killed) onKilled();
        }}
        // Armed on start too — a release outside the card still lands its click on the backdrop
        onPanStart={killed ? undefined : onPanStart}
        onPan={
          killed
            ? undefined
            : (_, info) =>
                vertical.current &&
                y.set(
                  rubberBand(
                    panFrom.current + info.offset.y,
                    0,
                    0,
                    ELASTIC_UP,
                    ELASTIC_DOWN,
                  ),
                )
        }
        onPanEnd={killed ? undefined : onPanEnd}
        style={{ y, touchAction: "pan-x" }}
        onPointerDownCapture={(e) => {
          downPos.current = { x: e.clientX, y: e.clientY };
        }}
        onClick={(e) => {
          e.stopPropagation();
          // A half-swipe released on the card must not open the app — fast flicks
          // can end before the drag ever starts, so check the raw pointer travel too
          const down = downPos.current;
          const moved =
            down &&
            (Math.abs(e.clientX - down.x) > 8 ||
              Math.abs(e.clientY - down.y) > 8);
          if (wasDragged.current || moved) {
            wasDragged.current = false;
            return;
          }
          onOpen();
        }}
        className="flex cursor-pointer flex-col gap-[calc(var(--u)*10)]"
      >
        <div className="flex items-center gap-[calc(var(--u)*8)] px-[calc(var(--u)*4)]">
          <AppTileVisual
            appId={appId}
            className="size-[calc(var(--u)*22)] shrink-0 rounded-[calc(var(--u)*5)]"
          />
          <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)] text-white">
            {app.label}
          </span>
        </div>
        {/* Live miniature of the app screen — same Redux state, input disabled */}
        <div
          className="relative overflow-hidden rounded-[calc(var(--u)*18)] border border-white/10 bg-[#0f1115]"
          style={{
            width: `calc(var(--u) * ${CARD_W})`,
            height: `calc(var(--u) * ${CARD_H})`,
          }}
        >
          <div
            className="pointer-events-none absolute left-0 top-0 select-none"
            style={{
              width: "calc(var(--u) * 390)",
              height: "calc(var(--u) * 844)",
              transform: `scale(${SCALE})`,
              transformOrigin: "top left",
            }}
          >
            <AppPreviewContext.Provider value={true}>
              {AppScreen && <AppScreen />}
            </AppPreviewContext.Provider>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/** app switcher — backgrounded apps as live cards, swipe a card up to kill it. */
export default function AppSwitcher() {
  const dispatch = useAppDispatch();
  const t = useLang();
  const blurFx = useBlurFx();
  const recentApps = useAppSelector((s) => s.phone.recentApps);
  const [closingAll, setClosingAll] = useState(false);
  useSwitcherAutoClose(recentApps.length);
  const {
    ref: stripRef,
    dragging,
    handlers: scrollHandlers,
  } = useDragScroll<HTMLDivElement>();
  const lastInteract = useRef(0);
  const downPos = useRef<{ x: number; y: number } | null>(null);
  const armCooldown = () => {
    lastInteract.current = performance.now();
  };

  return (
    // Pan handlers live on the root: a horizontal grab anywhere slides the strip
    <TgiGlass
      blur={12}
      className={cn(
        "absolute inset-0 z-20 rounded-[var(--screen-r)] [--bb-r:var(--screen-r)]",
        blurFx ? "bg-black/40" : "bg-black/70",
      )}
      style={{ "--bb-r": "var(--screen-r)" } as React.CSSProperties}
      {...scrollHandlers}
      onPointerDownCapture={(e) => {
        downPos.current = { x: e.clientX, y: e.clientY };
      }}
      onClick={(e) => {
        // Only a genuine motionless tap closes — any swipe spawns a ghost click here
        const down = downPos.current;
        if (
          down &&
          (Math.abs(e.clientX - down.x) > 8 || Math.abs(e.clientY - down.y) > 8)
        )
          return;
        if (performance.now() - lastInteract.current < CLOSE_COOLDOWN_MS)
          return;
        dispatch(setAppSwitcher(false));
      }}
    >
      {/* Full-height strip: the vertical clip edge is the screen edge, so a
          card flying up stays visible all the way out */}
      <div
        ref={stripRef}
        className={cn(
          "flex size-full items-center gap-[calc(var(--u)*20)] overflow-x-auto px-[calc(var(--u)*95)] [&::-webkit-scrollbar]:hidden",
          // Scroll snap fights a live scrollLeft pan — off while grabbing
          !dragging && "snap-x snap-mandatory",
        )}
      >
        {recentApps.map((appId) => (
          <SwitcherCard
            key={appId}
            appId={appId}
            onOpen={() => dispatch(openApp(appId))}
            onKilled={() => dispatch(removeRecentApp(appId))}
            onInteract={armCooldown}
            closing={closingAll}
          />
        ))}
      </div>
      {recentApps.length > 1 && !closingAll && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            armCooldown();
            setClosingAll(true);
          }}
          className="absolute bottom-[calc(var(--u)*44)] left-1/2 h-[calc(var(--u)*36)] cursor-pointer rounded-full bg-white/15 px-[calc(var(--u)*18)] text-[calc(var(--u)*14)] font-medium text-white transition-[background-color,transform,translate,scale,rotate] duration-150 -translate-x-1/2 hover:bg-white/25 active:-translate-x-1/2 active:scale-95"
        >
          {t("UI_CLOSE_ALL_APPS")}
        </button>
      )}
      {recentApps.length === 0 && (
        <p className="absolute inset-x-0 top-1/2 text-center text-[calc(var(--u)*14)] text-white/50 -translate-y-1/2">
          {t("UI_NO_RECENT_APPS")}
        </p>
      )}
    </TgiGlass>
  );
}
