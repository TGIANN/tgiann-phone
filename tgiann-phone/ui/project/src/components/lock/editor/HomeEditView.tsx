import { useState } from "react";
import { faDroplet, faFillDrip, faImage, faLink, faPalette } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import GlassButton from "@/components/GlassButton";
import { DEFAULT_WALLPAPER } from "@/lib/wallpapers";
import type { LockHome, LockScreenConfig } from "@/lib/lockScreen";
import HomePreview from "@/components/lock/editor/HomePreview";
import WallpaperSheet from "@/components/lock/editor/WallpaperSheet";
import HomeColorSheet from "@/components/lock/editor/HomeColorSheet";
import { EditorTopBar } from "@/components/lock/editor/EditorChrome";

function Option({ icon, label, active, onPress }: { icon: typeof faLink; label: string; active: boolean; onPress: () => void }) {
  return (
    <div className="flex w-[calc(var(--u)*68)] flex-col items-center gap-[calc(var(--u)*8)]">
      <GlassButton size={52} active={active} activeBg="#0a84ff" onPress={onPress}>
        <FaIcon icon={icon} className="size-[calc(var(--u)*19)]" />
      </GlassButton>
      <span className="text-[calc(var(--u)*12)] leading-none font-semibold text-white [text-shadow:0_calc(var(--u)*1)_calc(var(--u)*4)_rgba(0,0,0,0.4)]">{label}</span>
    </div>
  );
}

/** Home screen customizing: the paired home screen with Pair (the lock wallpaper), Color, Gradient, Photos
 *  (its own wallpaper) and the legibility Blur toggle at the bottom. */
export default function HomeEditView({ draft, onChange, onCancel, onDone }: { draft: LockScreenConfig; onChange: (lock: LockScreenConfig) => void; onCancel: () => void; onDone: () => void }) {
  const lang = useLang();
  const [sheet, setSheet] = useState<"photos" | "color" | null>(null);
  const home = draft.home;
  const setHome = (patch: Partial<LockHome>) => onChange({ ...draft, home: { ...home, ...patch } });
  const colorMode = (mode: "color" | "gradient") => {
    setHome({ mode });
    setSheet("color");
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      <HomePreview lock={draft} dock={false} />
      <div className="absolute inset-x-0 bottom-0 h-[calc(var(--u)*220)] bg-gradient-to-b from-[rgba(0,0,0,0)] to-[rgba(0,0,0,0.55)]" />
      <EditorTopBar onCancel={onCancel} onDone={onDone} />
      <div className="absolute inset-x-0 bottom-[calc(var(--u)*46)] flex justify-center gap-[calc(var(--u)*4)]">
        <Option icon={faLink} label={lang("UI_LOCKEDIT_PAIR")} active={home.mode === "same"} onPress={() => setHome({ mode: "same" })} />
        <Option icon={faPalette} label={lang("UI_LOCKEDIT_HOME_COLOR")} active={home.mode === "color"} onPress={() => colorMode("color")} />
        <Option icon={faFillDrip} label={lang("UI_LOCKEDIT_HOME_GRADIENT")} active={home.mode === "gradient"} onPress={() => colorMode("gradient")} />
        <Option icon={faImage} label={lang("UI_LOCKEDIT_PHOTOS")} active={home.mode === "own"} onPress={() => setSheet("photos")} />
        <Option icon={faDroplet} label={lang("UI_LOCKEDIT_BLUR")} active={home.blur} onPress={() => setHome({ blur: !home.blur })} />
      </div>
      <HomeColorSheet
        open={sheet === "color"}
        title={lang(home.mode === "gradient" ? "UI_LOCKEDIT_HOME_GRADIENT" : "UI_LOCKEDIT_HOME_COLOR")}
        color={home.color}
        onChange={(color) => setHome({ color })}
        onClose={() => setSheet(null)}
      />
      <WallpaperSheet
        open={sheet === "photos"}
        title={lang("UI_LOCKEDIT_HOME")}
        value={home.mode === "own" ? { id: home.id ?? DEFAULT_WALLPAPER, custom: home.custom } : undefined}
        onPick={(wallpaper) => {
          setHome({ mode: "own", id: wallpaper.id, custom: wallpaper.custom });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
    </div>
  );
}
