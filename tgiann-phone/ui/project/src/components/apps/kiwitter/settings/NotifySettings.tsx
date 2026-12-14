import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import SettingsGroup from "@/components/apps/kiwitter/settings/SettingsGroup";
import SettingsRow from "@/components/apps/kiwitter/settings/SettingsRow";

const POSTS_COLOR = "#f91880";

/** Phone notification switches of this phone; read once when the settings screen opens. */
export default function NotifySettings() {
  const lang = useLang();
  const t = useSocialTheme();
  const [allPosts, setAllPosts] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    kiwitterApi
      .notifySettings()
      .then((res) => {
        if (alive && res?.ok) setAllPosts(res.allPosts === true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const change = (on: boolean) => {
    setAllPosts(on);
    kiwitterApi
      .setNotifySettings(on)
      .then((res) => {
        if (!res?.ok) setAllPosts(!on);
      })
      .catch(() => setAllPosts(!on));
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)]">
      <SettingsGroup caption={lang("UI_SOCIAL_SETTINGS_NOTIFICATIONS")}>
        <SettingsRow
          icon={BellRing}
          color={POSTS_COLOR}
          title={lang("UI_KIWITTER_NOTIFY_ALL_POSTS")}
          toggle={{ on: allPosts === true, onChange: change }}
          disabled={allPosts === null}
        />
      </SettingsGroup>
      <p
        className="px-[calc(var(--u)*16)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*17)] text-pretty"
        style={{ color: t.muted }}
      >
        {lang("UI_KIWITTER_NOTIFY_ALL_POSTS_HINT")}
      </p>
    </div>
  );
}
