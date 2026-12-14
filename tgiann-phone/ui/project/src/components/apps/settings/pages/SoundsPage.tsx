import { AlarmClock, Bell, BellRing, Music } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setRingtone, setVibration, setVolume, setVolumeButtonsRinger, type VolumeKey } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { Card, RadioRow, Row, Section } from "@/components/apps/settings/parts";
import { SliderRow } from "@/components/apps/settings/SettingsSlider";

const SLIDERS: { key: VolumeKey; icon: typeof Music; langKey: string }[] = [
  { key: "media", icon: Music, langKey: "UI_SET_VOL_MEDIA" },
  { key: "ringtone", icon: Bell, langKey: "UI_SET_VOL_RINGTONE" },
  { key: "notification", icon: BellRing, langKey: "UI_SET_VOL_NOTIF" },
  { key: "alarm", icon: AlarmClock, langKey: "UI_SET_VOL_ALARM" },
];

export default function SoundsPage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const sync = useSyncSettings();
  const volumes = useAppSelector((s) => s.settings.volumes);
  const vibration = useAppSelector((s) => s.settings.vibration);
  const ringtones = useAppSelector((s) => s.phone.ringtones);
  const ringtoneId = useAppSelector((s) => s.settings.ringtoneId);
  const buttonsRinger = useAppSelector((s) => s.settings.volumeButtonsRinger);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*20)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      {SLIDERS.map(({ key, icon, langKey }) => (
        <SliderRow
          key={key}
          icon={icon}
          label={lang(langKey)}
          value={volumes[key]}
          onChange={(value) => dispatch(setVolume({ key, value }))}
          onCommit={sync}
        />
      ))}
      <Row
        label={lang("UI_SET_VIBRATION")}
        toggle={{
          on: vibration,
          onChange: (on) => {
            dispatch(setVibration(on));
            sync();
          },
        }}
        divider={false}
      />
      <Row
        label={lang("UI_SET_VOLUME_BUTTONS")}
        description={lang("UI_SET_VOLUME_BUTTONS_DESC")}
        toggle={{
          on: buttonsRinger,
          onChange: (on) => {
            dispatch(setVolumeButtonsRinger(on));
            sync();
          },
        }}
        divider={false}
      />
      {ringtones.length > 0 && (
        <Section title={lang("UI_SET_RINGTONE")}>
          <Card>
            {ringtones.map((ringtone, index) => (
              <RadioRow
                key={ringtone.id}
                label={ringtone.label}
                selected={ringtoneId === ringtone.id}
                onPress={() => {
                  dispatch(setRingtone(ringtone.id));
                  sync();
                }}
                divider={index < ringtones.length - 1}
              />
            ))}
          </Card>
        </Section>
      )}
    </div>
  );
}
