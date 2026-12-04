import { useEffect } from "react";
import useLocalStorageState from "use-local-storage-state";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setWallpaperTone } from "@/store/phoneSlice";
import { useBlurFx } from "@/hooks/useBlurFx";
import type { WallpaperDef } from "@/lib/wallpapers";
import { activeLockOf, homeWallpaperDef, lockWallpaperDef } from "@/lib/lockScreen";
import { DEFAULT_TONE, analyzeWallpaperTone, type WallpaperTone } from "@/lib/wallpaperTone";
import { prepareWallpaperGlass } from "@/lib/wallpaperGlass";
import { whenIdle } from "@/lib/idle";

const TONE_CACHE_MAX = 24;

/** Adaptive tone and the fake-glass copy, both worked out in idle time after the wallpaper paints. */
function WallpaperAdaptive({ def }: { def: WallpaperDef }) {
  const dispatch = useAppDispatch();
  const blurFx = useBlurFx();
  const [toneCache, setToneCache] = useLocalStorageState<Record<string, WallpaperTone>>("tgiann-phone.wallpaperTone", { defaultValue: {} });
  const cached = def.type === "image" ? toneCache[def.src] : undefined;

  useEffect(() => {
    if (def.type === "css") {
      dispatch(setWallpaperTone(def.tone ?? DEFAULT_TONE));
      return;
    }
    if (cached) {
      dispatch(setWallpaperTone(cached));
      return;
    }
    let cancelled = false;
    const cancelIdle = whenIdle(() => {
      analyzeWallpaperTone(def.src)
        .then((tone) => {
          if (cancelled) return;
          dispatch(setWallpaperTone(tone));
          setToneCache((prev) => Object.fromEntries([...Object.entries(prev).filter(([src]) => src !== def.src), [def.src, tone]].slice(-TONE_CACHE_MAX)));
        })
        .catch(() => {
          if (!cancelled) dispatch(setWallpaperTone(DEFAULT_TONE));
        });
    });
    return () => {
      cancelled = true;
      cancelIdle();
    };
  }, [def, cached, dispatch, setToneCache]);

  useEffect(() => {
    if (blurFx && def.type === "image") prepareWallpaperGlass(def.src);
  }, [def, blurFx]);

  return null;
}

/** Home screen layer over the lock wallpaper: its blurred copy ("blur") or its own wallpaper ("own"); it fades in on
 *  unlock and out on lock. Painted once, then only its opacity changes. */
function HomeLayer({ def, blur }: { def: WallpaperDef; blur: boolean }) {
  const unlocked = useAppSelector((s) => s.phone.lockState === "unlocked");
  // Scaled up so the soft blur edge stays outside the rounded screen; a touch darker
  const look = blur ? { filter: "blur(calc(var(--u) * 26)) brightness(0.92)", transform: "scale(1.15)" } : undefined;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300 will-change-[opacity]" style={{ opacity: unlocked ? 1 : 0 }}>
      {def.type === "image" ? (
        <img src={def.src} alt="" draggable={false} className="absolute inset-0 size-full object-cover select-none" style={look} />
      ) : (
        <div className="absolute inset-0" style={{ background: def.bg, ...look }} />
      )}
    </div>
  );
}

/** Static canvas behind lock/pin content; never moves during transitions. `adaptive` copies skip the tone and glass work. */
export default function Wallpaper({ adaptive = true }: { adaptive?: boolean }) {
  const lock = useAppSelector((s) => activeLockOf(s.settings.lockScreens, s.settings.lockScreenId));
  const tgiAvatar = useAppSelector((s) => s.settings.tgiAvatar);
  const unlocked = useAppSelector((s) => s.phone.lockState === "unlocked");
  const def = lockWallpaperDef(lock, tgiAvatar);
  const home = homeWallpaperDef(lock, tgiAvatar);
  const own = lock.home.mode !== "same" && home !== def;

  return (
    <div className="absolute inset-0">
      {adaptive && <WallpaperAdaptive def={unlocked && own ? home : def} />}
      {def.type === "image" ? (
        <img
          src={def.src}
          alt=""
          className="absolute inset-0 size-full object-cover select-none"
          draggable={false}
        />
      ) : (
        <div className="absolute inset-0" style={{ background: def.bg }} />
      )}
      {adaptive && (own || lock.home.blur) && <HomeLayer def={own ? home : def} blur={lock.home.blur} />}
      <div className="absolute inset-0 bg-gradient-to-b from-[rgba(22,21,19,0)] to-[rgba(22,21,19,0.7)]" />
    </div>
  );
}
