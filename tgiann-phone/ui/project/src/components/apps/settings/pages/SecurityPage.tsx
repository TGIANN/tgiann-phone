import { Lock, ScanFace } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { useLang } from "@/hooks/useLang";
import { Card, Row } from "@/components/apps/settings/parts";

export default function SecurityPage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const pin = useAppSelector((s) => s.phone.pin);
  const tgiFaces = useAppSelector((s) => s.settings.tgiFaces);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <Card>
        <Row
          icon={Lock}
          iconBg="#8e8e93"
          label={lang("UI_SET_PIN_CODE")}
          description={lang("UI_SET_PIN_DESC")}
          value={pin ? "****" : lang("UI_SET_PIN_NOT_SET")}
          onPress={() => dispatch(pushSettingsPage("pinSettings"))}
          divider={false}
        />
      </Card>
      <Card className={pin === null ? "pointer-events-none opacity-45" : undefined}>
        <Row
          icon={ScanFace}
          iconBg="#0089ff"
          label={lang("UI_SET_TGIFACE")}
          description={pin === null ? lang("UI_TGIFACE_NEED_PIN") : lang("UI_SET_TGIFACE_DESC")}
          value={tgiFaces.length ? lang("UI_TGIFACE_COUNT", tgiFaces.length) : lang("UI_SET_PIN_NOT_SET")}
          onPress={() => dispatch(pushSettingsPage("tgiFace"))}
          divider={false}
        />
      </Card>
    </div>
  );
}
