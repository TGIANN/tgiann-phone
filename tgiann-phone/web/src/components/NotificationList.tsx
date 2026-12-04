import NotificationClearRow from "@/components/lock/NotificationClearRow";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  AnimatePresence,
  animate,
  cancelFrame,
  frame,
  motion,
  useMotionValue,
  type PanInfo,
} from "motion/react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  removeNotifications,
  type PhoneNotification,
} from "@/store/notifSlice";
import { getAppMeta } from "@/lib/apps";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useBlurFx } from "@/hooks/useBlurFx";
import { cn } from "@/lib/utils";
import { rubberBand } from "@/lib/rubberBand";
import { openNotification } from "@/lib/openNotification";
import { useElapsedMinutes } from "@/hooks/useClock";
import Wallpaper from "@/components/Wallpaper";
import NotifTitle from "@/components/NotifTitle";
import NotifAppIcon from "@/components/notif/NotifAppIcon";
import { CalendarCardBody } from "@/components/notif/CalendarNotifBody";
import { calendarNotifInfo } from "@/components/notif/calendarNotif";
import chevronUpIcon from "@/assets/icons/chevron-up.svg";
import { usePhoneParked } from "@/components/phoneParked";
import { NOTIF_CONTROL, NOTIF_GLASS_HOVER, notifGlass, notifLip } from "@/components/notif/notifSurface";

const DISMISS_OFFSET = 90;
const DISMISS_VELOCITY = 600;
/** Rubber band of the swipe: the card follows the pointer at this rate. */
const SWIPE_ELASTIC = 0.7;

function timeLabel(time: number, nowText: string) {
  const diffMin = Math.floor((Date.now() - time) / 60000);
  if (diffMin < 1) return nowText;
  if (diffMin < 60) return `${diffMin}m`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h`;
  return `${Math.floor(diffHour / 24)}d`;
}

interface CardProps {
  notif: PhoneNotification;
  hideContent: boolean;
  /** Extra cards peeking behind (collapsed group), max 2 rendered. */
  behind?: number;
  pill?: "expand" | "collapse" | null;
  /** Card body click. */
  onOpen: () => void;
  onTogglePill?: () => void;
  /** Called after the slide-out animation finishes. */
  onDismissed: () => void;
}

function NotificationCard({
  notif,
  hideContent,
  behind = 0,
  pill = null,
  onOpen,
  onTogglePill,
  onDismissed,
}: CardProps) {
  const anim = useAnim();
  const t = useLang();
  const blurFx = useBlurFx();
  const app = getAppMeta(notif.app);
  const calendar = calendarNotifInfo(notif);
  const [dismissDir, setDismissDir] = useState<1 | -1 | null>(null);
  const x = useMotionValue(0);
  const panFrom = useRef(0);

  const onPanStart = () => {
    x.stop();
    const from = x.get();
    panFrom.current = typeof from === "number" ? from : 0;
  };

  const onPanEnd = (_: unknown, info: PanInfo) => {
    if (
      Math.abs(info.offset.x) > DISMISS_OFFSET ||
      Math.abs(info.velocity.x) > DISMISS_VELOCITY
    ) {
      setDismissDir(info.offset.x < 0 ? -1 : 1);
    } else {
      animate(x, 0, anim.dragRelease(info.velocity.x));
    }
  };

  const peek = Math.min(behind, 2);

  // The card and the lips of the stack behind it move as one: the lips are siblings of the card's glass, whose
  // clip-path would cut anything hanging below it
  return (
    <motion.div
      {...anim.notifCard}
      animate={
        dismissDir ? anim.notifDismiss(dismissDir) : anim.notifCard.animate
      }
      onAnimationComplete={() => {
        if (dismissDir) onDismissed();
      }}
      onPanStart={dismissDir ? undefined : onPanStart}
      onPan={
        dismissDir
          ? undefined
          : (_, info) =>
              x.set(
                rubberBand(
                  panFrom.current + info.offset.x,
                  0,
                  0,
                  SWIPE_ELASTIC,
                  SWIPE_ELASTIC,
                ),
              )
      }
      onPanEnd={dismissDir ? undefined : onPanEnd}
      style={{
        x,
        touchAction: "pan-y",
        marginBottom: peek
          ? `calc(var(--u) * ${peek === 1 ? 7 : 13})`
          : undefined,
      }}
      className="relative w-full shrink-0"
    >
      {/* Lips of the stacked cards: only the strip below the card edge (the card is translucent and would show
          anything under it), in the card's glass a step dimmer. --bb-r 0 keeps the blur clip from rounding their top. */}
      {peek >= 1 && (
        <div
          style={{ "--bb-r": "0px" } as CSSProperties}
          className={cn(
            "absolute inset-x-[calc(var(--u)*14)] top-full h-[calc(var(--u)*7)] rounded-b-[calc(var(--u)*10)]",
            notifLip(blurFx),
          )}
        />
      )}
      {peek >= 2 && (
        <div
          style={{ "--bb-r": "0px" } as CSSProperties}
          className={cn(
            "absolute inset-x-[calc(var(--u)*24)] top-[calc(100%+var(--u)*7)] h-[calc(var(--u)*6)] rounded-b-[calc(var(--u)*8)] opacity-70",
            notifLip(blurFx),
          )}
        />
      )}
      <div
        data-notif-card
        onClick={onOpen}
        className={cn(
          "relative w-full cursor-pointer rounded-[calc(var(--u)*14)] px-[calc(var(--u)*16)] py-[calc(var(--u)*12)] transition-colors duration-150",
          notifGlass(blurFx),
          NOTIF_GLASS_HOVER,
        )}
      >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-[calc(var(--u)*4)]">
          <div className="flex items-center gap-[calc(var(--u)*8)]">
            <NotifAppIcon appId={notif.app} size={20} />
            <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] text-white">
              {app.label}
            </span>
          </div>
          <span className="size-[calc(var(--u)*4)] rounded-full bg-white/70" />
          <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] text-white/70">
            {timeLabel(notif.time, t("UI_NOTIF_NOW"))}
          </span>
        </div>
        {pill && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onTogglePill?.();
            }}
            className={cn("flex size-[calc(var(--u)*24)] cursor-pointer items-center justify-center", NOTIF_CONTROL)}
          >
            <img
              src={chevronUpIcon}
              alt=""
              className={cn(
                "w-[calc(var(--u)*11)] select-none",
                pill === "expand" && "rotate-180",
              )}
              draggable={false}
            />
          </button>
        )}
      </div>
      <div className="mt-[calc(var(--u)*8)] flex flex-col gap-[calc(var(--u)*2)]">
        {hideContent ? (
          <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] text-white/70">
            {t("UI_NOTIF_HIDDEN")}
          </p>
        ) : calendar ? (
          <CalendarCardBody notif={notif} info={calendar} />
        ) : (
          <>
            <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium text-white">
              <NotifTitle notif={notif} />
            </p>
            {notif.message && (
              <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] text-white/70">
                {notif.message}
              </p>
            )}
          </>
        )}
      </div>
      </div>
    </motion.div>
  );
}

/**
 * Seamless scroll-edge dissolve: a masked copy of the static wallpaper sits
 * over the list edges, so cards melt into the background instead of clipping.
 * (mask-image on the CARDS/container would kill their backdrop-blur — this
 * overlay has no blur children, so the mask is safe.)
 */
function EdgeFade({
  side,
  visible,
  listTop,
}: {
  side: "top" | "bottom";
  visible: boolean;
  listTop: number;
}) {
  const top = side === "top" ? listTop : 684;
  const mask = `linear-gradient(${side === "top" ? "to bottom" : "to top"}, black 0%, black 25%, rgba(0,0,0,0.6) 55%, transparent 100%)`;
  return (
    <div
      className={cn(
        "absolute inset-x-0 overflow-hidden transition-opacity duration-200",
        visible ? "opacity-100" : "opacity-0",
      )}
      style={{
        top: `calc(var(--u) * ${top})`,
        height: "calc(var(--u) * 64)",
        WebkitMaskImage: mask,
        maskImage: mask,
      }}
    >
      <div
        className="absolute inset-x-0"
        style={{
          top: `calc(var(--u) * ${-top})`,
          height: "calc(var(--u) * 844)",
        }}
      >
        <Wallpaper adaptive={false} />
      </div>
    </div>
  );
}

interface NotificationListProps {
  /** Hide title/message (lock screen privacy setting). */
  hideContent?: boolean;
  /** Top of the list in u: right under the lock screen clock and widgets. */
  top?: number;
}

export default function NotificationList({
  hideContent = false,
  top = 276,
}: NotificationListProps) {
  const dispatch = useAppDispatch();
  const items = useAppSelector((s) => s.notif.items);
  const [expandedApp, setExpandedApp] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });
  const parked = usePhoneParked();
  useElapsedMinutes(items);

  const updateEdges = () => {
    const el = scrollRef.current;
    if (!el) return;
    const top = el.scrollTop > 4;
    const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 4;
    setEdges((prev) =>
      prev.top === top && prev.bottom === bottom ? prev : { top, bottom },
    );
  };

  // Newest-first per app; group order follows each app's newest item.
  const groups = useMemo(() => {
    const map = new Map<string, PhoneNotification[]>();
    for (const notif of items) {
      const list = map.get(notif.app);
      if (list) list.push(notif);
      else map.set(notif.app, [notif]);
    }
    return [...map.entries()];
  }, [items]);

  if (
    expandedApp &&
    !groups.some(([app, list]) => app === expandedApp && list.length > 1)
  ) {
    setExpandedApp(null);
  }

  // Re-check the edges while enter animations settle heights. Runs in
  // Motion's read phase so the measurement never lands after its DOM writes.
  // A parked phone is not rendered: measuring it would force layout, so it waits for the next pick-up.
  useEffect(() => {
    if (parked) return;
    const start = performance.now();
    const tick = () => {
      updateEdges();
      if (performance.now() - start < 500) frame.read(tick);
    };
    frame.read(tick);
    return () => cancelFrame(tick);
  }, [groups, expandedApp, parked]);

  const openNotif = (notif: PhoneNotification) => {
    openNotification(notif, dispatch, true);
  };

  const dismiss = (app: string, ids: number[]) => {
    dispatch(removeNotifications(ids));
    fetchNui("notificationDismissed", { app, ids }).catch(() => {});
  };

  return (
    <div className="pointer-events-none absolute inset-0">
      <div
        data-notif-scroll
        ref={scrollRef}
        onScroll={updateEdges}
        style={{ top: `calc(var(--u) * ${top})` }}
        className="pointer-events-auto absolute inset-x-[calc(var(--u)*16)] bottom-[calc(var(--u)*96)] flex flex-col gap-[calc(var(--u)*16)] overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex-1 shrink-0" />
        {items.length > 0 && <NotificationClearRow count={items.length} onClear={() => groups.forEach(([app, list]) => dismiss(app, list.map((n) => n.id)))} />}
        <AnimatePresence>
          {groups.flatMap(([app, list]) => {
            const expanded = expandedApp === app && list.length > 1;
            if (expanded) {
              return list.map((notif, index) => (
                <NotificationCard
                  key={notif.id}
                  notif={notif}
                  hideContent={hideContent}
                  pill={index === 0 ? "collapse" : null}
                  onTogglePill={() => setExpandedApp(null)}
                  onOpen={() => openNotif(notif)}
                  onDismissed={() => dismiss(app, [notif.id])}
                />
              ));
            }
            const front = list[0];
            const grouped = list.length > 1;
            return (
              <NotificationCard
                key={front.id}
                notif={front}
                hideContent={hideContent}
                behind={list.length - 1}
                pill={grouped ? "expand" : null}
                onTogglePill={() => setExpandedApp(app)}
                onOpen={() =>
                  grouped ? setExpandedApp(app) : openNotif(front)
                }
                onDismissed={() =>
                  dismiss(
                    app,
                    list.map((n) => n.id),
                  )
                }
              />
            );
          })}
        </AnimatePresence>
      </div>
      <EdgeFade side="top" visible={edges.top} listTop={top} />
      <EdgeFade side="bottom" visible={edges.bottom} listTop={top} />
    </div>
  );
}
