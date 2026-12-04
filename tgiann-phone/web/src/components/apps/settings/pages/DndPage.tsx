import { Moon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setDndPrefs, setDoNotDisturb } from "@/store/settingsSlice";
import { DND_ALLOW_CALLS, type DndAllowCalls } from "@/store/settingsTypes";
import { useLang } from "@/hooks/useLang";
import { flashSilent } from "@/lib/pulseSilent";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, RadioRow, Row, Section } from "@/components/apps/settings/parts";

const CALL_KEYS: Record<DndAllowCalls, string> = {
  everyone: "UI_SET_DND_EVERYONE",
  favorites: "UI_SET_DND_FAVORITES",
  nobody: "UI_SET_DND_NOBODY",
};

/** Do Not Disturb: on/off, whose calls still ring, repeated calls. */
export default function DndPage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const sync = useSyncSettings();
  const on = useAppSelector((s) => s.settings.doNotDisturb);
  const allowCalls = useAppSelector((s) => s.settings.dndAllowCalls);
  const repeatedCalls = useAppSelector((s) => s.settings.dndRepeatedCalls);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*20)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <Card>
        <Row
          icon={Moon}
          iconBg="#5e5ce6"
          label={lang("UI_SET_DND")}
          description={lang("UI_SET_DND_DESC")}
          toggle={{
            on,
            onChange: (next) => {
              dispatch(setDoNotDisturb(next));
              flashSilent(next);
              sync();
            },
          }}
          divider={false}
        />
      </Card>

      <Section title={lang("UI_SET_DND_ALLOW_CALLS")}>
        <Card>
          {DND_ALLOW_CALLS.map((value, i) => (
            <RadioRow
              key={value}
              label={lang(CALL_KEYS[value])}
              selected={allowCalls === value}
              onPress={() => {
                dispatch(setDndPrefs({ allowCalls: value }));
                sync();
              }}
              divider={i < DND_ALLOW_CALLS.length - 1}
            />
          ))}
        </Card>
        <p className="px-[calc(var(--u)*16)] pt-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
          {lang("UI_SET_DND_ALLOW_DESC")}
        </p>
      </Section>

      <Card>
        <Row
          label={lang("UI_SET_DND_REPEATED")}
          description={lang("UI_SET_DND_REPEATED_DESC")}
          toggle={{
            on: repeatedCalls,
            onChange: (next) => {
              dispatch(setDndPrefs({ repeatedCalls: next }));
              sync();
            },
          }}
          divider={false}
        />
      </Card>
    </div>
  );
}
