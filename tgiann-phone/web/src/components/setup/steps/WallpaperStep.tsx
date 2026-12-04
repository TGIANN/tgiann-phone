import { Images } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setLockWallpaper } from "@/store/settingsSlice";
import { activeLockOf } from "@/lib/lockScreen";
import { useLang } from "@/hooks/useLang";
import { TGI_AVATAR_WALLPAPER, WALLPAPERS, getWallpaper, type WallpaperDef } from "@/lib/wallpapers";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import VirtualList from "@/components/VirtualList";
import { usePageNav } from "@/components/setup/stepContext";
import SetupPage from "@/components/setup/SetupPage";
import WallpaperThumb from "@/components/setup/wallpaper/WallpaperThumb";

const PER_ROW = 3;

/** Built in wallpapers in rows of three, the TGI Avatar poster first when the player made one. */
function wallpaperRows(tgiAvatar: string): [string, WallpaperDef][][] {
  const entries: [string, WallpaperDef][] = [...(tgiAvatar ? [[TGI_AVATAR_WALLPAPER, getWallpaper(TGI_AVATAR_WALLPAPER, "", tgiAvatar)] as [string, WallpaperDef]] : []), ...Object.entries(WALLPAPERS)];
  return Array.from({ length: Math.ceil(entries.length / PER_ROW) }, (_, i) => entries.slice(i * PER_ROW, i * PER_ROW + PER_ROW));
}

export default function WallpaperStep() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const { next } = usePageNav();
  const wallpaperId = useAppSelector((s) => activeLockOf(s.settings.lockScreens, s.settings.lockScreenId).wallpaper.id);
  const tgiAvatar = useAppSelector((s) => s.settings.tgiAvatar);

  const renderRow = (row: [string, WallpaperDef][]) => (
    <div className="grid grid-cols-3 gap-[calc(var(--u)*12)] px-[calc(var(--u)*4)]">
      {row.map(([id, def]) => (
        <WallpaperThumb
          key={id}
          def={def}
          label={lang(`UI_WALLPAPER_${id.toUpperCase()}`)}
          selected={wallpaperId === id}
          bg={t.bg}
          placeholder={t.card}
          onPick={() => dispatch(setLockWallpaper({ id }))}
        />
      ))}
    </div>
  );

  return (
    <SetupPage icon={Images} iconBg="#ff375f" title={lang("UI_SETUP_WALLPAPER")} subtitle={lang("UI_SETUP_WALLPAPER_SUB")} primary={{ label: lang("UI_SETUP_CONTINUE"), onPress: next }} fill>
      <VirtualList
        items={wallpaperRows(tgiAvatar)}
        estimateSize={184}
        gap={12}
        paddingStart={4}
        paddingEnd={8}
        getItemKey={(row) => row[0][0]}
        renderItem={renderRow}
        className="-mx-[calc(var(--u)*4)] min-h-0 flex-1"
      />
    </SetupPage>
  );
}
