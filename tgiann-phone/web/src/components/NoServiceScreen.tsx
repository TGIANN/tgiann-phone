import { WifiOff } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";

/** Shown in place of an app that needs the internet while the phone has no signal. */
export default function NoServiceScreen() {
  const lang = useLang();
  const t = useSettingsTheme();

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*40)]" style={{ background: t.bg }}>
      <span className="flex size-[calc(var(--u)*56)] items-center justify-center rounded-full" style={{ background: t.chipBg }}>
        <WifiOff className="w-[calc(var(--u)*26)]" style={{ color: t.chipIcon }} />
      </span>
      <p className="text-center text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-semibold" style={{ color: t.text }}>
        {lang("UI_NO_SERVICE_TITLE")}
      </p>
      <p className="text-center text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
        {lang("UI_NO_SERVICE_TEXT")}
      </p>
    </div>
  );
}
