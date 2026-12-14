import { useAppDispatch } from "@/app/hooks";
import { setMotionLevel } from "@/store/settingsSlice";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import MotionLevelPicker from "@/components/apps/settings/MotionLevelPicker";

export default function AnimationsPage() {
  const dispatch = useAppDispatch();
  const sync = useSyncSettings();

  return (
    <div className="px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <MotionLevelPicker
        onChange={(level) => {
          dispatch(setMotionLevel(level));
          sync();
        }}
      />
    </div>
  );
}
