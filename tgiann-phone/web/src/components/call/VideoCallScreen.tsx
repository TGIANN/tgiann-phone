import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Loader2,
  Mic,
  MicOff,
  PersonStanding,
  PhoneOff,
  Sparkles,
  SwitchCamera,
  Video,
  VideoOff,
  Volume2,
  type LucideIcon,
} from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useDisplayName } from "@/hooks/useContactName";
import { useVideoStreams } from "@/lib/videoStreams";
import {
  flipVideoCamera,
  setVideoZoom,
  startVideo,
  stopVideo,
  VIDEO_ZOOMS,
} from "@/lib/videoCall";
import {
  AMBIENT_EFFECTS,
  BACKGROUND_EFFECTS,
  FACE_EFFECTS,
  setAmbientEffect,
  setBackgroundEffect,
  setFaceEffect,
  useFaceEffects,
  type EffectItem,
  type EffectsStatus,
} from "@/lib/faceEffects";
import { hangupCall, setCallMute, setCallSpeaker } from "@/lib/call";
import { useAnim } from "@/lib/anim";
import { cn } from "@/lib/utils";
import VideoTile from "@/components/call/VideoTile";
import VideoCameraNotice from "@/components/call/VideoCameraNotice";
import {
  formatCallTimer,
  useCallAvatar,
  useCallElapsed,
  useCallName,
} from "@/components/call/useCallInfo";
import type { PhoneCallView } from "@/types/phone";
import { TgiGlass } from "@/components/glass/TgiGlass";
import Tooltip from "@/components/Tooltip";
import tripodIcon from "@/assets/camera/tripod.svg";
import StickGlyph from "@/components/StickGlyph";
import { shortenStick, stepStick, stickLabel, stickTooltip, toggleTripod, useStick, useTripod } from "@/lib/cameraTripod";
import { usePose } from "@/lib/cameraPose";
import PoseMenu from "@/components/apps/camera/PoseMenu";

/* Video call layout: the other side fills the screen, a small name + timer
   pill at the top, the selfie tile in a corner (drag it to any corner, tap it
   for the camera menu: zoom and flip), a translucent control bar at the
   bottom that stays put. Groups get a grid where the one talking stands out. */

const PIP_W = 100;
const PIP_H = 150;
const PIP_MARGIN = 16;
/** Closest the tile may get to the frame while dragging. */
const PIP_EDGE = 10;
/** The tile never covers the top pill or the control bar: these are its corner insets. */
const PIP_TOP = 108;
const PIP_BOTTOM = 190;
const SCREEN_W = 390;
const SCREEN_H = 844;

type Corner = "tl" | "tr" | "bl" | "br";

/** Position of each corner for the selfie tile (design units). */
function cornerPos(corner: Corner) {
  const x = corner.endsWith("r") ? SCREEN_W - PIP_MARGIN - PIP_W : PIP_MARGIN;
  const y = corner.startsWith("b") ? SCREEN_H - PIP_BOTTOM - PIP_H : PIP_TOP;
  return { x, y };
}

interface VideoCallScreenProps {
  call: PhoneCallView;
}

function BarButton({
  icon: Icon,
  active,
  danger,
  onPress,
  label,
}: {
  icon: LucideIcon;
  active?: boolean;
  danger?: boolean;
  onPress: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onPress}
      aria-label={label}
      className={cn(
        "flex size-[calc(var(--u)*46)] cursor-pointer items-center justify-center rounded-full transition duration-150 hover:brightness-110 active:scale-94",
        danger
          ? "bg-[#ff453a] text-white"
          : active
            ? "bg-white text-[#111111]"
            : "bg-white/20 text-white",
      )}
    >
      <Icon className="w-[calc(var(--u)*22)]" strokeWidth={1.9} />
    </button>
  );
}

function RemoteTile({
  call,
  number,
  className,
  label,
  talking,
}: {
  call: PhoneCallView;
  number: string;
  className?: string;
  label?: boolean;
  talking?: boolean;
}) {
  const lang = useLang();
  const streams = useVideoStreams();
  const name = useDisplayName(number);
  const avatar = useCallAvatar(number);
  const p = call.participants?.find((x) => x.number === number);
  const stream = p?.video ? (streams.remote[number] ?? null) : null;
  return (
    <VideoTile
      stream={stream}
      name={name}
      avatar={avatar}
      connecting={p?.video === true && !stream}
      offText={p?.video ? undefined : lang("UI_CALL_CAMERA_OFF")}
      muted={p?.muted}
      pausedText={p?.hold ? lang("UI_CALL_PAUSED") : undefined}
      label={label ? name : undefined}
      className={cn(
        className,
        talking && "ring-[calc(var(--u)*3)] ring-[#34c759]",
      )}
    />
  );
}

type EffectTab = "face" | "fun" | "bg";

function EffectButton({
  selected,
  label,
  emoji,
  onPress,
}: {
  selected: boolean;
  label: string;
  emoji: string;
  onPress: () => void;
}) {
  return (
    <button
      onClick={onPress}
      title={label}
      className={cn(
        "flex size-[calc(var(--u)*40)] cursor-pointer items-center justify-center rounded-full text-[calc(var(--u)*20)] leading-none transition duration-150 hover:brightness-110 active:scale-92",
        selected ? "bg-white text-[#111111]" : "bg-white/15 text-white",
      )}
    >
      {emoji}
    </button>
  );
}

/** Effect panel above the control bar: three tabs (face sticker, floating
 *  particles, background), each with "none" plus its items; wraps to a
 *  second row instead of scrolling. Shows the trackers' state. */
function EffectPicker() {
  const lang = useLang();
  const fx = useFaceEffects();
  const [tab, setTab] = useState<EffectTab>("face");
  const tabs: { id: EffectTab; label: string }[] = [
    { id: "face", label: lang("UI_CALL_FX_TAB_FACE") },
    { id: "fun", label: lang("UI_CALL_FX_TAB_FUN") },
    { id: "bg", label: lang("UI_CALL_FX_TAB_BG") },
  ];
  const status: EffectsStatus =
    tab === "face" ? fx.faceStatus : fx.segmentStatus;

  const row = <T extends string>(
    items: EffectItem<T>[],
    current: T | null,
    pick: (id: T | null) => void,
  ) => (
    <div className="flex max-w-[calc(var(--u)*330)] flex-wrap items-center justify-center gap-[calc(var(--u)*6)]">
      <EffectButton
        selected={current === null}
        label={lang("UI_CALL_EFFECT_NONE")}
        emoji="🚫"
        onPress={() => pick(null)}
      />
      {items.map((item) => (
        <EffectButton
          key={item.id}
          selected={current === item.id}
          label={lang(item.langKey)}
          emoji={item.emoji}
          onPress={() => pick(item.id)}
        />
      ))}
    </div>
  );

  return (
    <TgiGlass
      blur={12}
      rim
      className={cn(
        "flex flex-col items-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*24)] bg-black/50 px-[calc(var(--u)*12)] py-[calc(var(--u)*10)]",
      )}
    >
      <div className="flex items-center gap-[calc(var(--u)*4)] rounded-full bg-white/10 p-[calc(var(--u)*3)]">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "h-[calc(var(--u)*26)] cursor-pointer rounded-full px-[calc(var(--u)*12)] text-[calc(var(--u)*12)] font-medium transition duration-150",
              tab === t.id
                ? "bg-white text-[#111111]"
                : "text-white/80 hover:bg-white/10",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "face" && row(FACE_EFFECTS, fx.face, setFaceEffect)}
      {tab === "fun" && row(AMBIENT_EFFECTS, fx.ambient, setAmbientEffect)}
      {tab === "bg" &&
        row(BACKGROUND_EFFECTS, fx.background, setBackgroundEffect)}
      {status === "loading" && (
        <span className="flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*11)] text-white/70">
          <Loader2
            className="w-[calc(var(--u)*12)] animate-spin"
            strokeWidth={2.2}
          />
          {lang("UI_CALL_EFFECTS_LOADING")}
        </span>
      )}
      {status === "failed" && tab !== "fun" && (
        <span className="text-[calc(var(--u)*11)] text-[#ff6b60]">
          {lang("UI_CALL_EFFECTS_FAILED")}
        </span>
      )}
    </TgiGlass>
  );
}

/** Camera menu over the selfie tile: zoom steps, the flip, the tripod, the selfie stick and the pose buttons; the
 *  pose button opens the pose menu under it. */
function CameraMenu({
  zoom,
  onZoom,
  onFlip,
}: {
  zoom: number;
  onZoom: (level: number) => void;
  onFlip: () => void;
}) {
  const lang = useLang();
  const tripod = useTripod();
  const stick = useStick();
  const pose = usePose();
  const [poseOpen, setPoseOpen] = useState(false);
  const showPoses = poseOpen && pose.enabled;
  return (
    <div className="flex flex-col items-end gap-[calc(var(--u)*6)]">
    <TgiGlass
      blur={10}
      rim
      className={cn(
        "flex items-center gap-[calc(var(--u)*4)] rounded-full bg-black/55 p-[calc(var(--u)*4)]",
      )}
    >
      {VIDEO_ZOOMS.map((level) => (
        <button
          key={level}
          onClick={() => onZoom(level)}
          className={cn(
            "h-[calc(var(--u)*26)] min-w-[calc(var(--u)*32)] cursor-pointer rounded-full px-[calc(var(--u)*6)] text-[calc(var(--u)*11)] font-semibold tabular-nums transition duration-150",
            level === zoom
              ? "bg-white text-[#111111]"
              : "text-white/85 hover:bg-white/15",
          )}
        >
          {level}x
        </button>
      ))}
      <button
        onClick={onFlip}
        className="flex size-[calc(var(--u)*26)] cursor-pointer items-center justify-center rounded-full text-white transition duration-150 hover:bg-white/15"
      >
        <SwitchCamera className="w-[calc(var(--u)*15)]" strokeWidth={2} />
      </button>
      {tripod.enabled && (
        <Tooltip label={lang(tripod.on ? "UI_CAMERA_TRIPOD_PICK_UP" : "UI_CAMERA_TRIPOD_PLACE")} className="inline-flex">
          <button
            type="button"
            aria-label={lang(tripod.on ? "UI_CAMERA_TRIPOD_PICK_UP" : "UI_CAMERA_TRIPOD_PLACE")}
            onClick={() => void toggleTripod()}
            className={cn(
              "flex size-[calc(var(--u)*26)] cursor-pointer items-center justify-center rounded-full transition duration-150",
              tripod.on ? "bg-[#0089ff]" : "hover:bg-white/15",
            )}
          >
            <img src={tripodIcon} alt="" className="w-[calc(var(--u)*15)]" />
          </button>
        </Tooltip>
      )}
      {stick.enabled && (
        <Tooltip label={stickTooltip(stick.level, lang)} className="inline-flex">
          <button
            type="button"
            aria-label={lang(stickLabel(stick.level))}
            onClick={() => void stepStick()}
            onContextMenu={shortenStick}
            className={cn(
              "flex size-[calc(var(--u)*26)] cursor-pointer items-center justify-center rounded-full transition duration-150",
              stick.level > 0 ? "bg-[#0089ff]" : "hover:bg-white/15",
            )}
          >
            <span className="flex text-white">
              <StickGlyph level={stick.level} size={15} />
            </span>
          </button>
        </Tooltip>
      )}
      {pose.enabled && (
        <Tooltip label={lang("UI_CAMERA_POSE")} className="inline-flex">
          <button
            type="button"
            aria-label={lang("UI_CAMERA_POSE")}
            onClick={() => setPoseOpen(!poseOpen)}
            className={cn(
              "flex size-[calc(var(--u)*26)] cursor-pointer items-center justify-center rounded-full text-white transition duration-150",
              showPoses ? "bg-[#0089ff]" : "hover:bg-white/15",
            )}
          >
            <PersonStanding className="w-[calc(var(--u)*15)]" strokeWidth={2} />
          </button>
        </Tooltip>
      )}
    </TgiGlass>
    {showPoses && <PoseMenu compact className="h-[calc(var(--u)*250)]" />}
    </div>
  );
}

export default function VideoCallScreen({ call }: VideoCallScreenProps) {
  const lang = useLang();
  const anim = useAnim();
  const streams = useVideoStreams();
  const videoOn = useAppSelector((s) => s.activeCall.videoOn);
  const talking = useAppSelector((s) => s.activeCall.talking);
  // The website demo ships without the face tracking model (it needs the game camera)
  const effectsAllowed = useAppSelector(
    (s) => s.phone.videoCalls.effects.active,
  ) && import.meta.env.MODE !== "demo";
  const fx = useFaceEffects();
  const anyEffect =
    fx.face !== null || fx.ambient !== null || fx.background !== null;
  const [effectsOpen, setEffectsOpen] = useState(false);
  const elapsed = useCallElapsed();
  const me = call.participants?.find((p) => p.number === call.me);
  const others = (call.participants ?? []).filter(
    (p) => p.number !== call.me && p.state === "joined",
  );
  const grid = others.length > 1;
  const first = others[0]?.number;
  const name = useCallName(first, call);
  const myAvatar = useCallAvatar(call.me);
  // Who is talking (the latest one wins the big tile in a group)
  const speaker = others.find((p) => talking[p.number])?.number;

  const [pos, setPos] = useState(() => cornerPos("tr"));
  const [menuOpen, setMenuOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const screenRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    px: number;
    py: number;
    x: number;
    y: number;
    k: number;
    moved: boolean;
  } | null>(null);
  const u = (n: number) => `calc(var(--u) * ${n})`;
  const onRight = pos.x + PIP_W / 2 > SCREEN_W / 2;
  const menuAbove = pos.y + PIP_H / 2 > SCREEN_H / 2;

  /** px per design unit, from the screen box itself. */
  const unit = () =>
    (screenRef.current?.getBoundingClientRect().height ?? 844) / SCREEN_H;

  // Own pointer drag: the tile stays at least PIP_EDGE from the frame while it moves and snaps to a corner on release
  const onPipDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      px: e.clientX,
      py: e.clientY,
      x: pos.x,
      y: pos.y,
      k: unit(),
      moved: false,
    };
    setDragging(true);
  };
  const onPipMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.px) / d.k;
    const dy = (e.clientY - d.py) / d.k;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;
    setPos({
      x: Math.min(SCREEN_W - PIP_W - PIP_EDGE, Math.max(PIP_EDGE, d.x + dx)),
      y: Math.min(SCREEN_H - PIP_H - PIP_EDGE, Math.max(PIP_EDGE, d.y + dy)),
    });
  };
  const onPipUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d) return;
    e.stopPropagation();
    if (!d.moved) {
      if (!videoOn) void startVideo();
      else setMenuOpen((v) => !v);
      return;
    }
    setMenuOpen(false);
    const cx = pos.x + PIP_W / 2;
    const cy = pos.y + PIP_H / 2;
    setPos(
      cornerPos(
        `${cy < SCREEN_H / 2 ? "t" : "b"}${cx < SCREEN_W / 2 ? "l" : "r"}` as Corner,
      ),
    );
  };

  return (
    <div
      ref={screenRef}
      className="absolute inset-0 bg-black"
      onClick={() => setMenuOpen(false)}
    >
      {/* Remote picture(s): one full screen, or a grid where the talker takes a full row */}
      <div
        className={cn(
          "absolute inset-0",
          grid &&
            "grid grid-cols-2 auto-rows-fr gap-[calc(var(--u)*3)] p-[calc(var(--u)*3)] pt-[calc(var(--u)*100)] pb-[calc(var(--u)*150)]",
        )}
      >
        {others.map((p) => (
          <RemoteTile
            key={p.number}
            call={call}
            number={p.number}
            label={grid}
            talking={grid && talking[p.number] === true}
            className={
              grid
                ? cn(
                    "rounded-[calc(var(--u)*14)]",
                    speaker === p.number && others.length > 2 && "col-span-2",
                  )
                : "absolute inset-0"
            }
          />
        ))}
      </div>

      {/* Top: name + timer pill */}
      <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--u)*58)] flex justify-center">
        <TgiGlass
          blur={10}
          rim
          className={cn(
            "flex flex-col items-center rounded-full bg-black/45 px-[calc(var(--u)*18)] py-[calc(var(--u)*7)]",
          )}
        >
          <span className="max-w-[calc(var(--u)*240)] truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold text-white">
            {grid ? lang("UI_CALL_PARTICIPANTS", others.length + 1) : name}
          </span>
          <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] tabular-nums text-white/70">
            {lang("UI_CALL_VIDEO_CALL")} · {formatCallTimer(elapsed)}
          </span>
        </TgiGlass>
      </div>

      {/* Selfie tile: drag anywhere inside the frame, snaps to a corner, tap for the camera menu */}
      <div
        onPointerDown={onPipDown}
        onPointerMove={onPipMove}
        onPointerUp={onPipUp}
        onPointerCancel={onPipUp}
        onClick={(e) => e.stopPropagation()}
        className="absolute z-10 cursor-grab touch-none select-none active:cursor-grabbing"
        style={{
          width: u(PIP_W),
          height: u(PIP_H),
          left: 0,
          top: 0,
          transform: `translate(${u(pos.x)}, ${u(pos.y)})`,
          transition: dragging
            ? "none"
            : `transform ${anim.dur(0.25)}s cubic-bezier(0.2,0.8,0.2,1)`,
        }}
      >
        <VideoTile
          stream={videoOn ? streams.local : null}
          name={lang("UI_CALL_YOU")}
          avatar={myAvatar}
          offText={lang("UI_CALL_CAMERA_OFF")}
          avatarSize={44}
          mirror
          className="size-full rounded-[calc(var(--u)*16)] shadow-[0_calc(var(--u)*8)_calc(var(--u)*24)_rgba(0,0,0,0.55)]"
        />
        <AnimatePresence>
          {menuOpen && videoOn && (
            <motion.div
              key="cam-menu"
              {...anim.menuPop}
              style={{
                transformOrigin: menuAbove ? "bottom center" : "top center",
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "absolute flex justify-center",
                onRight ? "right-0" : "left-0",
                menuAbove
                  ? "bottom-[calc(100%+var(--u)*8)]"
                  : "top-[calc(100%+var(--u)*8)]",
              )}
            >
              <CameraMenu
                zoom={zoom}
                onZoom={(level) => {
                  setZoom(level);
                  setVideoZoom(level);
                }}
                onFlip={() => {
                  flipVideoCamera();
                  setZoom(1);
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!effectsOpen && <VideoCameraNotice />}

      {/* Effect strip */}
      <AnimatePresence>
        {effectsOpen && videoOn && (
          <motion.div
            key="fx"
            {...anim.menuPop}
            style={{ transformOrigin: "bottom center" }}
            className="absolute inset-x-[calc(var(--u)*16)] bottom-[calc(var(--u)*126)] z-20 flex justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <EffectPicker />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom control bar (always there) */}
      <div
        className="absolute inset-x-[calc(var(--u)*20)] bottom-[calc(var(--u)*56)] z-20 flex justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <TgiGlass
          blur={12}
          rim
          className={cn(
            "flex items-center gap-[calc(var(--u)*8)] rounded-full bg-black/45 px-[calc(var(--u)*10)] py-[calc(var(--u)*8)]",
          )}
        >
          <BarButton
            icon={Volume2}
            label={lang("UI_CALL_SPEAKER")}
            active={me?.speaker}
            onPress={() => void setCallSpeaker(!me?.speaker)}
          />
          <BarButton
            icon={SwitchCamera}
            label={lang("UI_CALL_FLIP")}
            onPress={() => {
              flipVideoCamera();
              setZoom(1);
            }}
          />
          <BarButton
            icon={me?.muted ? MicOff : Mic}
            label={lang("UI_CALL_MUTE")}
            active={me?.muted}
            onPress={() => void setCallMute(!me?.muted)}
          />
          <BarButton
            icon={videoOn ? Video : VideoOff}
            label={lang("UI_CALL_VIDEO")}
            active={!videoOn}
            onPress={() => (videoOn ? stopVideo() : void startVideo())}
          />
          {effectsAllowed && videoOn && (
            <BarButton
              icon={Sparkles}
              label={lang("UI_CALL_EFFECTS")}
              active={effectsOpen || anyEffect}
              onPress={() => setEffectsOpen((v) => !v)}
            />
          )}
          <BarButton
            icon={PhoneOff}
            label={lang("UI_CALL_END")}
            danger
            onPress={() => void hangupCall()}
          />
        </TgiGlass>
      </div>
    </div>
  );
}
