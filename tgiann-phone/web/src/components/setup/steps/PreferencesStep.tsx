import { BellOff, SlidersHorizontal } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setHideNotifContentOnLock, setMotionLevel } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { Card, Row } from "@/components/apps/settings/parts";
import MotionLevelPicker from "@/components/apps/settings/MotionLevelPicker";
import { usePageNav } from "@/components/setup/stepContext";
import SetupPage from "@/components/setup/SetupPage";

export default function PreferencesStep() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { next } = usePageNav();
  const hide = useAppSelector((s) => s.settings.hideNotifContentOnLock);

  return (
    <SetupPage icon={SlidersHorizontal} iconBg="#636366" title={lang("UI_SETUP_PREFS")} subtitle={lang("UI_SETUP_PREFS_SUB")} primary={{ label: lang("UI_SETUP_CONTINUE"), onPress: next }}>
      <div className="flex flex-col gap-[calc(var(--u)*16)]">
        <Card>
          <Row
            icon={BellOff}
            iconBg="#ff3b30"
            label={lang("UI_SETUP_NOTIF_HIDE")}
            description={lang("UI_SETUP_NOTIF_HIDE_SUB")}
            toggle={{ on: hide, onChange: (on) => dispatch(setHideNotifContentOnLock(on)) }}
            divider={false}
          />
        </Card>
        <MotionLevelPicker onChange={(id) => dispatch(setMotionLevel(id))} demoHeight={110} showHint={false} />
      </div>
    </SetupPage>
  );
}
