import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import useLocalStorageState from "use-local-storage-state";
import { useLookHoldKey } from "@/hooks/useLookHoldKey";
import { useBlurFx } from "@/hooks/useBlurFx";
import { Mouse, Move, PersonStanding } from "lucide-react";
import { isEnvBrowser, useNuiEvent } from "fivem-nui-react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openApp, setCameraLandscape } from "@/store/phoneSlice";
import {
  addGalleryItem,
  setGalleryData,
  type GalleryItem,
  type GalleryPayload,
} from "@/store/gallerySlice";
import { useLang } from "@/hooks/useLang";
import RemoteImage from "@/components/RemoteImage";
import { useAnim } from "@/lib/anim";
import { useIsAppPreview } from "@/lib/appPreview";
import { cn } from "@/lib/utils";
import { createGameView, type GameView } from "@lib-shared/video/gameView";
import { phoneFallsRight } from "@/lib/phoneOrientation";
import { captureFrame } from "@/lib/captureFrame";
import { uploadPhoto, selectMediaUploading } from "@/lib/photoUpload";
import {
  beginCaptureUpload,
  cancelCapture,
  captureKinds,
  finishCapture,
} from "@/lib/cameraCapture";
import { useVideoRecorder } from "@/components/apps/camera/useVideoRecorder";
import CameraModeSwitch from "@/components/apps/camera/CameraModeSwitch";
import {
  CAMERA_MODES,
  type CameraMode,
} from "@/components/apps/camera/cameraModes";
import { useDragLook } from "@/hooks/useDragLook";
import GlassButton from "@/components/GlassButton";
import { MOCK_TAKE_PHOTO, MOCK_GALLERY } from "@/dev/mockNui";
import flashIcon from "@/assets/camera/flash.svg";
import gridIcon from "@/assets/camera/grid.svg";
import rotateIcon from "@/assets/camera/rotate.svg";
import rotateScreenIcon from "@/assets/camera/rotatescreen.svg";
import tripodIcon from "@/assets/camera/tripod.svg";
import StickGlyph from "@/components/StickGlyph";
import Tooltip from "@/components/Tooltip";
import { shortenStick, stepStick, stickTooltip, toggleTripod, useStick, useTripod } from "@/lib/cameraTripod";
import { usePose } from "@/lib/cameraPose";
import PoseMenu from "@/components/apps/camera/PoseMenu";
import devFallback from "@/assets/wallpapers/lossantos.webp";
import { TgiGlass } from "@/components/glass/TgiGlass";
import { takeCameraLaunch } from "@/lib/cameraLaunch";
import { useVolumeButtonHandler } from "@/lib/sideButtons";

const ZOOM_LEVELS = [
  { label: ".8x", fov: 70 },
  { label: "1x", fov: 55 },
  { label: "1.5x", fov: 37 },
  { label: "2x", fov: 27 },
] as const;
const DEFAULT_ZOOM = 1;
/** Selector pitch: pill 34u + gap 10u — the picked level slides to center. */
const ZOOM_PITCH = 44;

const sendCameraLook = (dx: number, dy: number) => {
  fetchNui("cameraLook", { dx, dy }).catch(() => {});
};

export default function CameraApp() {
  const dispatch = useAppDispatch();
  const t = useLang();
  const blurFx = useBlurFx();
  const anim = useAnim();
  const isPreview = useIsAppPreview();
  const tripod = useTripod();
  const stick = useStick();
  const pose = usePose();
  const [poseOpen, setPoseOpen] = useState(false);
  const lastItem = useAppSelector(
    (s) => s.gallery.items[0] as GalleryItem | undefined,
  );
  const galleryLoaded = useAppSelector((s) => s.gallery.loaded);
  const landscape = useAppSelector((s) => s.phone.cameraLandscape);
  // landscape: the chips would read sideways (the other controls counter-rotate), the button hides too
  const posesOffered = pose.enabled && !isPreview && !landscape;
  const showPoses = poseOpen && posesOffered;
  const phoneScale = useAppSelector((s) => s.settings.phoneScale);
  const phonePos = useAppSelector((s) => s.settings.phonePos);
  // Phone tips ±90° — content spins the opposite way to stay upright
  const iconRotation = landscape
    ? phoneFallsRight(phonePos.right, phoneScale)
      ? -90
      : 90
    : 0;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<GameView | null>(null);
  const switcherOpen = useAppSelector((s) => s.phone.appSwitcherOpen);
  const hideUi = useAppSelector((s) => s.phone.hideUi);
  const [kinds] = useState(captureKinds);
  const [launch] = useState(takeCameraLaunch);
  const modes = CAMERA_MODES.filter((m) =>
    m === "video" ? kinds?.video !== false : kinds?.photo !== false,
  );
  const [mode, setMode] = useState<CameraMode>(
    kinds
      ? !kinds.photo || kinds.startVideo
        ? "video"
        : "photo"
      : launch === "video" || launch === "square"
        ? launch
        : "photo",
  );
  const [flash, setFlash] = useState(false);
  const [gridOn, setGridOn] = useState(false);
  const [front, setFront] = useState(launch !== "selfie");
  const [zoomIdx, setZoomIdx] = useState(DEFAULT_ZOOM);
  const [shotFlash, setShotFlash] = useState(false);
  const [busy, setBusy] = useState(false);
  // A photo already on its way (even from a closed camera) blocks the next shot
  const uploading = useAppSelector(selectMediaUploading);
  const { recording, processing, elapsed, failed, start, stop } =
    useVideoRecorder(canvasRef, viewRef);
  const [hintSeen, setHintSeen] = useLocalStorageState(
    "tgiann-phone.cameraLookHint",
    { defaultValue: false },
  );
  const [hintVisible, setHintVisible] = useState(!hintSeen);
  const holdKey = useLookHoldKey(hintVisible);
  const hintDragPx = useRef(0);
  const [hintIcon, setHintIcon] = useState<"drag" | "scroll">("drag");

  useEffect(() => {
    if (!hintVisible) return;
    const timer = setInterval(
      () => setHintIcon((v) => (v === "drag" ? "scroll" : "drag")),
      2500,
    );
    return () => clearInterval(timer);
  }, [hintVisible]);

  const dismissHint = () => {
    if (!hintVisible) return;
    setHintVisible(false);
    setHintSeen(true);
  };

  // While the look key is held the mouse belongs to the game, so the page never sees the drag
  useNuiEvent<{ active?: boolean }>("lookHold", (data) => {
    if (data?.active === true) dismissHint();
  });

  // Gallery thumb needs the list even before the gallery app was ever opened
  useEffect(() => {
    if (galleryLoaded) return;
    fetchNui<GalleryPayload>(
      "galleryList",
      {},
      { mockData: MOCK_GALLERY, mockDelay: 300 },
    )
      .then((data) => dispatch(setGalleryData(data)))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Switcher preview miniatures must not flip the game into camera mode
    if (isPreview) return;
    fetchNui("cameraMode", { open: true }).catch(() => {});
    const canvas = canvasRef.current;
    const view =
      canvas && !isEnvBrowser()
        ? createGameView(canvas, { fitDisplay: true })
        : null;
    viewRef.current = view;
    return () => {
      view?.destroy();
      viewRef.current = null;
      dispatch(setCameraLandscape(false));
      fetchNui("cameraMode", { open: false }).catch(() => {});
      // Left without shooting — a chat waiting for a photo gets nothing
      cancelCapture();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    viewRef.current?.setActive(recording || (!switcherOpen && !hideUi));
  }, [recording, switcherOpen, hideUi]);

  const lookHandlers = useDragLook(sendCameraLook, {
    ignore: "button",
    // Tutorial only clears once the player actually performs the drag it teaches
    onTravel: (px) => {
      if (!hintVisible) return;
      hintDragPx.current += px;
      if (hintDragPx.current > 40) dismissHint();
    },
  });
  const setZoom = (idx: number) => {
    const next = Math.min(ZOOM_LEVELS.length - 1, Math.max(0, idx));
    if (next === zoomIdx) return;
    setZoomIdx(next);
    fetchNui("cameraZoom", { fov: ZOOM_LEVELS[next].fov }).catch(() => {});
  };

  // The wheel zooms wherever the cursor is, on the phone or over the game around it (the page covers the screen);
  // while the look key gives the mouse to the game, the client sends the wheel as cameraZoomStep
  const zoomBy = useRef((_dir: 1 | -1) => {});
  zoomBy.current = (dir) => setZoom(zoomIdx + dir);
  useEffect(() => {
    if (isPreview) return;
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0) zoomBy.current(e.deltaY < 0 ? 1 : -1);
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [isPreview]);
  useNuiEvent<{ dir?: number }>("cameraZoomStep", (data) => {
    if (!isPreview && (data?.dir === 1 || data?.dir === -1)) zoomBy.current(data.dir);
  });

  const flipCamera = () => {
    setFront((prev) => !prev);
    setZoomIdx(DEFAULT_ZOOM);
    fetchNui("cameraZoom", { fov: ZOOM_LEVELS[DEFAULT_ZOOM].fov }).catch(
      () => {},
    );
    fetchNui("cameraFlip", { front: !front }).catch(() => {});
  };

  const takePhoto = async () => {
    if (busy || uploading) return;
    setBusy(true);
    setShotFlash(true);
    setTimeout(() => setShotFlash(false), 250);

    const orientation =
      mode === "square" ? "square" : landscape ? "landscape" : "portrait";
    let item: GalleryItem | null = null;
    if (isEnvBrowser()) {
      item = (MOCK_TAKE_PHOTO as GalleryItem | undefined) ?? null;
    } else {
      // The photo is cut straight out of the live game canvas — no
      // screenshot-basic round trip, the mode decides the crop
      const canvas = canvasRef.current;
      const read = () =>
        canvas ? captureFrame(canvas, orientation) : Promise.resolve(null);
      const blob = await (viewRef.current
        ? viewRef.current.captureFull(read)
        : read());
      // The shutter frees right after the capture; the upload itself is tracked
      // globally (pulse activity) and keeps the next shot blocked until it lands
      setBusy(false);
      if (blob) {
        beginCaptureUpload();
        item = await uploadPhoto(blob, orientation);
      }
    }
    if (isEnvBrowser() && item?.id) dispatch(addGalleryItem(item));
    setBusy(false);
    // A chat asked for this shot: hand the url over and go back there
    if (item?.url) finishCapture(item.url);
    else cancelCapture(true);
  };

  const onShutter = () => {
    if (mode !== "video") {
      void takePhoto();
    } else if (recording) {
      void stop();
    } else {
      void start(landscape ? "landscape" : "portrait");
    }
  };

  // Volume buttons are the shutter
  useVolumeButtonHandler(() => {
    onShutter();
    return true;
  }, !isPreview);

  // TGI Key "Selfie": the game camera starts on the other side, flip it once
  useEffect(() => {
    if (launch === "selfie" && !isPreview) fetchNui("cameraFlip", { front: false }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const timeLabel = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  return (
    <div
      className="absolute inset-0 touch-none overflow-hidden"
      {...lookHandlers}
    >
      <div className="absolute inset-0 bg-black" />
      <div className="absolute inset-0">
        {(() => {
          const square = mode === "square";
          const feedStyle: React.CSSProperties = square
            ? {
                width: "var(--screen-w)",
                height: "var(--screen-w)",
                position: "absolute",
                left: "50%",
                // Centered in the visible area above the 167u bottom panel
                top: "calc((100% - var(--u) * 167) / 2)",
                transform: `translate(-50%, -50%) rotate(${landscape ? iconRotation : 0}deg)`,
                borderRadius: "var(--screen-r)",
              }
            : landscape
              ? {
                  width: "var(--screen-h)",
                  height: "var(--screen-w)",
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  transform: `translate(-50%, -50%) rotate(${iconRotation}deg)`,
                  borderRadius: "var(--screen-r)",
                }
              : {
                  width: "100%",
                  height: "100%",
                };
          return isEnvBrowser() ? (
            <img
              src={devFallback}
              alt=""
              className="object-cover"
              style={feedStyle}
              draggable={false}
            />
          ) : (
            <canvas
              ref={canvasRef}
              className="object-cover"
              style={feedStyle}
            />
          );
        })()}
      </div>

      {gridOn && (
        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-[calc(var(--u)*167)]">
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/30" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/30" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/30" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/30" />
        </div>
      )}

      <AnimatePresence>
        {shotFlash && (
          <motion.div
            key="flash"
            className="pointer-events-none absolute inset-0 z-20 bg-white"
            {...anim.cameraFlash}
          />
        )}
      </AnimatePresence>

      {/* First-open tutorial: hold & drag to look */}
      <AnimatePresence>
        {hintVisible && (
          <motion.div
            key="lookhint"
            {...anim.menuPopGlass}
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          >
            <TgiGlass
              blur={8}
              className={cn(
                "flex flex-col items-center gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*16)] px-[calc(var(--u)*20)] py-[calc(var(--u)*16)]",
                blurFx ? "bg-black/55" : "bg-black/80",
              )}
              style={
                {
                  "--bb-r": "calc(var(--u) * 16)",
                  transform: `rotate(${iconRotation}deg)`,
                  transition: "transform 300ms ease-out",
                } as React.CSSProperties
              }
            >
              <AnimatePresence mode="wait">
                {hintIcon === "drag" ? (
                  <motion.span
                    key="drag"
                    {...anim.crossfade}
                    animate={{
                      opacity: 1,
                      transform:
                        anim.dur(1) > 0
                          ? [
                              "translateX(-8px)",
                              "translateX(8px)",
                              "translateX(-8px)",
                            ]
                          : "none",
                    }}
                    transition={{
                      ...anim.crossfade.transition,
                      transform: {
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                    }}
                  >
                    <Move
                      className="w-[calc(var(--u)*28)] text-white"
                      strokeWidth={2}
                    />
                  </motion.span>
                ) : (
                  <motion.span
                    key="scroll"
                    {...anim.crossfade}
                    animate={{
                      opacity: 1,
                      transform:
                        anim.dur(1) > 0
                          ? [
                              "translateY(-3px)",
                              "translateY(3px)",
                              "translateY(-3px)",
                            ]
                          : "none",
                    }}
                    transition={{
                      ...anim.crossfade.transition,
                      transform: {
                        duration: 1.2,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                    }}
                  >
                    <Mouse
                      className="w-[calc(var(--u)*28)] text-white"
                      strokeWidth={2}
                    />
                  </motion.span>
                )}
              </AnimatePresence>
              <p className="max-w-[calc(var(--u)*200)] text-center text-[calc(var(--u)*13)] font-medium leading-[calc(var(--u)*18)] text-white">
                {t("UI_CAM_LOOK_HINT")}
              </p>
              {holdKey && (
                <p className="flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*12)] font-medium text-[rgba(255,255,255,0.8)]">
                  <kbd className="rounded-[calc(var(--u)*5)] bg-white px-[calc(var(--u)*6)] font-sans text-[calc(var(--u)*11)] leading-[calc(var(--u)*18)] font-bold text-black">
                    {holdKey}
                  </kbd>
                  {t("UI_CAM_LOOK_HOLD_HINT")}
                </p>
              )}
            </TgiGlass>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top controls */}
      <motion.div
        {...anim.cameraTop}
        className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*32)] flex items-center justify-between"
      >
        <div className="flex items-center gap-[calc(var(--u)*16)]">
          {tripod.enabled && !isPreview && (
            <Tooltip label={t(tripod.on ? "UI_CAMERA_TRIPOD_PICK_UP" : "UI_CAMERA_TRIPOD_PLACE")} side="bottom" className="inline-flex">
              <GlassButton icon={tripodIcon} active={tripod.on} contentRotation={iconRotation} onPress={() => void toggleTripod()} />
            </Tooltip>
          )}
          {stick.enabled && !isPreview && (
            <Tooltip label={stickTooltip(stick.level, t)} side="bottom" className="inline-flex">
              <GlassButton active={stick.level > 0} contentRotation={iconRotation} onPress={() => void stepStick()} onContextMenu={shortenStick}>
                <StickGlyph level={stick.level} size={24} />
              </GlassButton>
            </Tooltip>
          )}
          {posesOffered && (
            <Tooltip label={t("UI_CAMERA_POSE")} side="bottom" className="inline-flex">
              <GlassButton active={showPoses} contentRotation={iconRotation} onPress={() => setPoseOpen(!poseOpen)}>
                <PersonStanding className="w-[calc(var(--u)*24)]" strokeWidth={2} />
              </GlassButton>
            </Tooltip>
          )}
        </div>
        <div className="flex items-center gap-[calc(var(--u)*16)]">
          <GlassButton
            icon={flashIcon}
            active={flash}
            activeBg="#e0a800"
            contentRotation={iconRotation}
            onPress={() => setFlash(!flash)}
          />
          <GlassButton
            icon={gridIcon}
            active={gridOn}
            contentRotation={iconRotation}
            onPress={() => setGridOn(!gridOn)}
          />
          <GlassButton
            icon={rotateScreenIcon}
            active={landscape}
            contentRotation={iconRotation}
            onPress={() => dispatch(setCameraLandscape(!landscape))}
          />
        </div>
      </motion.div>

      {/* Recording pill — below the top row, clear of the TGI Pulse */}
      {mode === "video" && recording && (
        <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--u)*88)] z-10 flex justify-center">
          <div
            className="flex items-center gap-[calc(var(--u)*7)] rounded-full bg-[#e02945] px-[calc(var(--u)*12)] py-[calc(var(--u)*6)]"
            style={{
              transform: `rotate(${iconRotation}deg)`,
              transition: "transform 300ms ease-out",
            }}
          >
            <motion.span
              {...anim.recPulse}
              className="size-[calc(var(--u)*8)] rounded-full bg-white"
            />
            <span className="text-[calc(var(--u)*15)] font-semibold leading-none text-white">
              {timeLabel}
            </span>
          </div>
        </div>
      )}

      {/* Selfie poses down the left edge, under the pose button: the free hand shows on the right of the picture */}
      <AnimatePresence>
        {showPoses && (
          <motion.div
            key="poses"
            {...anim.menuPopGlass}
            style={{ transformOrigin: "top left" }}
            className="absolute top-[calc(var(--u)*100)] bottom-[calc(var(--u)*232)] left-[calc(var(--u)*16)] flex"
          >
            <PoseMenu />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Zoom selector — the picked level slides to the center */}
      <div className="absolute inset-x-0 bottom-[calc(var(--u)*180)] flex justify-center py-[calc(var(--u)*6)]">
        <motion.div
          className="flex items-center gap-[calc(var(--u)*10)]"
          animate={{
            x: `calc(var(--u) * ${((ZOOM_LEVELS.length - 1) / 2 - zoomIdx) * ZOOM_PITCH})`,
          }}
          transition={{ type: "spring", stiffness: 420, damping: 38 }}
        >
          {ZOOM_LEVELS.map((level, i) => (
            <button
              key={level.label}
              onClick={() => setZoom(i)}
              className="flex size-[calc(var(--u)*34)] shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/40 transition-transform duration-200"
              style={{ transform: i === zoomIdx ? "scale(1.18)" : "scale(1)" }}
            >
              <span
                className={cn(
                  "text-[calc(var(--u)*12)] font-semibold leading-none",
                  i === zoomIdx ? "text-[#ffd60a]" : "text-white/85",
                )}
                style={{
                  transform: `rotate(${iconRotation}deg)`,
                  transition: "transform 300ms ease-out",
                  display: "inline-block",
                }}
              >
                {level.label}
              </span>
            </button>
          ))}
        </motion.div>
      </div>

      {/* Bottom panel */}
      <TgiGlass
        as={motion.div}
        blur={4}
        {...anim.cameraPanel}
        className={cn(
          "absolute inset-x-0 bottom-0 h-[calc(var(--u)*167)]",
          // Square mode has nothing behind the panel — translucency only shows an
          // ugly tone step against the black stage, so it goes fully opaque
          mode === "square"
            ? "bg-black"
            : blurFx
              ? "bg-[rgba(16,18,22,0.6)]"
              : "bg-[rgba(16,18,22,0.9)]",
        )}
        style={{
          borderBottomLeftRadius: "var(--screen-r)",
          borderBottomRightRadius: "var(--screen-r)",
          clipPath:
            "inset(calc(var(--u) * -2) 0 0 0 round 0 0 var(--screen-r) var(--screen-r))",
        }}
      >
        <div className="absolute inset-x-[calc(var(--u)*24)] top-[calc(var(--u)*24)] flex items-center justify-between">
          <button
            onClick={() => dispatch(openApp("gallery"))}
            className="size-[calc(var(--u)*44)] cursor-pointer overflow-hidden rounded-full bg-black/40 transition duration-150 active:opacity-70"
          >
            {lastItem && (
              <span
                className="block size-full"
                style={{
                  transform: `rotate(${iconRotation}deg)`,
                  transition: "transform 300ms ease-out",
                }}
              >
                <motion.span
                  key={lastItem.id}
                  {...anim.thumbPop}
                  className="block size-full"
                >
                  {lastItem.type === "image" ? (
                    <RemoteImage personal
                      src={lastItem.url}
                      className="size-full object-cover"
                      iconSize={16}
                    />
                  ) : (
                    <video
                      src={lastItem.url}
                      muted
                      className="size-full object-cover"
                    />
                  )}
                </motion.span>
              </span>
            )}
          </button>

          <button
            onClick={onShutter}
            disabled={busy || processing || uploading}
            className="relative flex size-[calc(var(--u)*68)] cursor-pointer items-center justify-center p-0 disabled:opacity-60"
          >
            <span className="absolute inset-0 rounded-full border-[calc(var(--u)*2.5)] border-white" />
            {/* Fixed box, the stop square is a clip-path inset: no layout per frame */}
            <span
              className={cn(
                "size-[calc(var(--u)*57)] transition-[clip-path,background-color] duration-200",
                mode === "video" ? "bg-[#e02945]" : "bg-white",
              )}
              style={{
                clipPath: recording
                  ? "inset(calc(var(--u) * 13.5) round calc(var(--u) * 8))"
                  : "inset(0 round calc(var(--u) * 28.5))",
              }}
            />
          </button>

          <GlassButton
            icon={rotateIcon}
            contentRotation={iconRotation}
            onPress={flipCamera}
          />
        </div>

        <CameraModeSwitch
          mode={mode}
          modes={modes}
          locked={recording || processing}
          onChange={setMode}
        />
      </TgiGlass>

      {/* Video post-processing (voice merge + upload) */}
      <AnimatePresence>
        {processing && (
          <motion.div
            key="proc"
            {...anim.fade}
            className="absolute inset-0 z-30 flex items-center justify-center bg-black/70"
          >
            <div
              className="flex flex-col items-center gap-[calc(var(--u)*14)]"
              style={{
                transform: `rotate(${iconRotation}deg)`,
                transition: "transform 300ms ease-out",
              }}
            >
              <span className="size-[calc(var(--u)*36)] animate-spin rounded-full border-[calc(var(--u)*3)] border-white/25 border-t-white" />
              <p className="text-[calc(var(--u)*14)] font-medium text-white">
                {t("UI_CAM_SAVING")}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {uploading && !processing && (
        <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--u)*90)] flex justify-center">
          <span className="flex items-center gap-[calc(var(--u)*8)] rounded-full bg-black/55 px-[calc(var(--u)*14)] py-[calc(var(--u)*7)]">
            <span className="size-[calc(var(--u)*14)] animate-spin rounded-full border-[calc(var(--u)*2)] border-white/30 border-t-white" />
            <span className="text-[calc(var(--u)*13)] font-medium text-white">
              {t("UI_CAM_UPLOADING")}
            </span>
          </span>
        </div>
      )}
      {failed && !processing && (
        <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--u)*90)] flex justify-center">
          <p
            className="text-center text-[calc(var(--u)*13)] font-medium text-[#ff453a]"
            style={{
              transform: `rotate(${iconRotation}deg)`,
              transition: "transform 300ms ease-out",
            }}
          >
            {t("UI_CAM_UPLOAD_FAILED")}
          </p>
        </div>
      )}
    </div>
  );
}
