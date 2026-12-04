import { Signal, SignalZero } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openApp } from "@/store/phoneSlice";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";

/** Shown instead of the call app while the SIM system is on and no SIM is inserted. */
export default function NoSimView() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const disabled = useAppSelector((s) => s.phone.sim?.disabled === true);

  const openSimSettings = () => {
    dispatch(openApp("settings"));
    dispatch(pushSettingsPage("sim"));
  };

  return (
    <div className="flex size-full flex-col items-center justify-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*40)]">
      <span className="flex size-[calc(var(--u)*56)] items-center justify-center rounded-full" style={{ background: t.chipBg }}>
        {disabled ? (
          <SignalZero className="w-[calc(var(--u)*26)]" style={{ color: t.chipIcon }} />
        ) : (
          <Signal className="w-[calc(var(--u)*26)]" style={{ color: t.chipIcon }} />
        )}
      </span>
      <p className="text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-semibold" style={{ color: t.text }}>
        {lang(disabled ? "UI_SIM_DISABLED" : "UI_SIM_NONE_INSERTED")}
      </p>
      <p className="text-center text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
        {lang(disabled ? "UI_SIM_DISABLED_DESC" : "UI_CALLS_NO_SIM_DESC")}
      </p>
      <button
        onClick={openSimSettings}
        className="mt-[calc(var(--u)*8)] cursor-pointer rounded-full bg-[#0089ff] px-[calc(var(--u)*24)] py-[calc(var(--u)*10)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] font-medium text-white transition duration-150 hover:brightness-110 active:scale-96"
      >
        {lang("UI_OPEN_SETTINGS")}
      </button>
    </div>
  );
}
