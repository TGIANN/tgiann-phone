import { useAppDispatch } from "@/app/hooks";
import { setGlassQuality } from "@/store/settingsSlice";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import GlassQualityPicker from "@/components/apps/settings/GlassQualityPicker";

export default function GlassPage() {
  const dispatch = useAppDispatch();
  const sync = useSyncSettings();

  return (
    <div className="px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <GlassQualityPicker
        onChange={(quality) => {
          dispatch(setGlassQuality(quality));
          sync();
        }}
      />
    </div>
  );
}
