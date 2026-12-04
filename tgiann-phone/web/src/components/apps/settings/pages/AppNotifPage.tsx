import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setAppNotifEnabled, setAppNotifOptions } from "@/store/settingsSlice";
import { DEFAULT_NOTIF_OPTIONS, type AppNotifOptions } from "@/store/settingsTypes";
import { getAppMeta } from "@/lib/apps";
import { useNotifCategories } from "@/lib/notifCategories";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { Card, Row, Section } from "@/components/apps/settings/parts";
import AppTileVisual from "@/components/home/tiles/AppTileVisual";

/** Notifications of one app: allow, sounds, badges, and every notification type it sends on its own switch. */
export default function AppNotifPage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const sync = useSyncSettings();
  const appId = useAppSelector((s) => s.settingsApp.selectedAppId) ?? "";
  const on = useAppSelector((s) => s.settings.appNotifPrefs[appId] ?? true);
  const options = useAppSelector((s) => s.settings.appNotifOptions[appId]) ?? DEFAULT_NOTIF_OPTIONS;
  const categories = useNotifCategories(appId);
  if (!appId) return null;

  const patch = (next: Partial<AppNotifOptions>) => {
    dispatch(setAppNotifOptions({ appId, patch: next }));
    sync();
  };
  const toggleCategory = (id: string, enabled: boolean) =>
    patch({ muted: enabled ? options.muted.filter((m) => m !== id) : [...options.muted.filter((m) => m !== id), id] });

  return (
    <div className="flex flex-col gap-[calc(var(--u)*20)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <div className="flex flex-col items-center gap-[calc(var(--u)*10)] py-[calc(var(--u)*6)]">
        <AppTileVisual appId={appId} className="size-[calc(var(--u)*64)]" />
        <p className="text-[calc(var(--u)*17)] font-semibold" style={{ color: t.text }}>
          {getAppMeta(appId).label}
        </p>
      </div>

      <Card>
        <Row
          label={lang("UI_SET_NOTIF_ALLOW")}
          toggle={{
            on,
            onChange: (next) => {
              dispatch(setAppNotifEnabled({ appId, on: next }));
              sync();
            },
          }}
          divider={false}
        />
      </Card>

      {on && (
        <Section title={lang("UI_SET_NOTIF_ALERTS")}>
          <Card>
            <Row label={lang("UI_SET_NOTIF_SOUNDS")} toggle={{ on: options.sound, onChange: (sound) => patch({ sound }) }} />
            <Row label={lang("UI_SET_NOTIF_BADGES")} description={lang("UI_SET_NOTIF_BADGES_DESC")} toggle={{ on: options.badge, onChange: (badge) => patch({ badge }) }} divider={false} />
          </Card>
        </Section>
      )}

      {on && categories.length > 0 && (
        <Section title={lang("UI_SET_NOTIF_TYPES")}>
          <Card>
            {categories.map((category, i) => (
              <Row
                key={category.id}
                label={category.label}
                toggle={{ on: !options.muted.includes(category.id), onChange: (enabled) => toggleCategory(category.id, enabled) }}
                divider={i < categories.length - 1}
              />
            ))}
          </Card>
          <p className="px-[calc(var(--u)*16)] pt-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
            {lang("UI_SET_NOTIF_TYPES_DESC")}
          </p>
        </Section>
      )}
    </div>
  );
}
